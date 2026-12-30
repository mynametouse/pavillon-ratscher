// ===================== natur-hirnholz 5: things from one's own trunk (HIRNHOLZ, pure – gathered by gb_mehr.js) =====================
// The covering 'hirnholz' for ways (gb_weg.js), a place of slices or wooden paving, the outdoor kitchen (straight, round a corner, in a curve, single modules)
// and furniture. Each thing says what it takes from which log (B.info.stamm: [{ art, d cm, l m, was }]), how long its wood dries, and is built of named
// pieces, from which gb_hirn_werk.js makes its plan. Every piece rests on something: nothing floats, nothing is drawn that would not hold.
import { GBFORM } from './gb_form.js';
import { GBWEG } from './gb_weg.js';
import { GBHIRNBILD } from './gb_hirn_bild.js';
import { GBHIRN } from './gb_hirn.js';
import { GBSTAMM } from './gb_stamm.js';
export const HIRNHOLZ = (() => {
  const { kit, sec, rahmen, von } = GBHIRN,
    h2 = GBHIRNBILD.h2,
    A = GBHIRNBILD.ARTEN,
    mix = (a, b, t) => a + (b - a) * t,
    r1 = v => Math.round(v * 10) / 10,
    r2 = v => Math.round(v * 100) / 100,
    X = [1, 0, 0],
    Y = [0, 1, 0],
    Z = [0, 0, 1];
  // ---------------- choices ----------------
  const HOLZ = {
    eiche: 'hart und schwer, hält draußen gut 15 Jahre',
    laerche: 'aus dem eigenen Wald, hält draußen gut 10 Jahre',
    robinie: 'das dauerhafteste heimische Holz, auch im Boden',
    esche: 'hell und zäh, nur unter Dach dauerhaft',
    nuss: 'dunkel und edel, besser unter Dach',
    buche: 'hart und glatt, draußen nur unter Dach',
  };
  const holzart = (ids, def) => ({
    k: 'holzart',
    name: 'Holz',
    def,
    opt: ids.map(id => ({ id, name: A[id].name, text: HOLZ[id] })),
  });
  const ober = def => ({
    k: 'ober',
    name: 'Oberfläche',
    def,
    opt: [
      { id: 'roh', name: 'Frisch', text: 'wie von der Säge' },
      { id: 'oel', name: 'Geölt', text: 'jedes Frühjahr einmal nachölen' },
      { id: 'grau', name: 'Vergraut', text: 'nach zwei Wintern ohne Öl' },
    ],
  });
  const vorgabe = W => Object.fromEntries(W.map(w => [w.k, w.def]));

  // ---------------- what it takes ----------------
  // the phases of every thing: [name, text] each (gb_aufbau.js reads B.phasen)
  const PHASEN = {
    halbstammbank: [
      [
        'Auflager',
        'Zwei kurze Stammstücke unten flach sägen, damit sie nicht rollen, und oben die Mulde für den Halbstamm mit der Säge ausformen.',
      ],
      [
        'Halbstamm',
        'Den Stamm der Länge nach auftrennen, die Kanten brechen und die Hälfte mit der flachen Seite nach oben in die Mulden legen.',
      ],
      [
        'Lehne',
        'Zwei Pfosten schräg in den Boden graben, die Bohle mit Baumkante von hinten verschrauben. So lehnt man sich an Holz und nicht an Schrauben.',
      ],
    ],
    baumtisch: [
      [
        'Gestell',
        'Zwei Böcke aus Kantholz bauen, dazwischen ein langes Holz, das sie auseinanderhält. Alles steht, bevor die schwere Bohle kommt.',
      ],
      [
        'Tischplatte',
        'Die Bohle entrinden, von beiden Seiten eben hobeln und auf das Gestell legen. Schrauben von unten in Langlöchern, denn sie arbeitet.',
      ],
      [
        'Schwalbenschwänze',
        'Quer über den Riss Taschen stemmen und Schwalbenschwänze aus Nussbaum einleimen. Danach schleifen und zweimal ölen.',
      ],
    ],
    drechselhocker: [
      [
        'Drehen',
        'Ein nasses Stück Stamm auf der Drehbank rund drehen, die Rillen einstechen und die Stirnseiten sofort mit Wachs dicht streichen.',
      ],
      [
        'Trocknen und ölen',
        'Ein halbes Jahr langsam im Schuppen trocknen lassen, nachschleifen und satt ölen. Ein kleiner Riss bis zum Kern gehört dazu.',
      ],
    ],
    bocktisch: [
      [
        'Böcke',
        'Zwei gleiche Böcke bauen: vier schräge Beine, oben der Holm, unten ein Brett auf jeder Seite, das sie zusammenhält.',
      ],
      [
        'Bohlen',
        'Die Bohlen nebeneinander auflegen und von unten mit zwei Leisten halten. So ist der Tisch schnell auf- und wieder abgebaut.',
      ],
    ],
    skulptursitz: [
      [
        'Fuß und Sitz',
        'Das Stammstück aufstellen, die Sitzhöhe ringsum anzeichnen und bis zum Rücken einsägen, dann von oben herunter das vordere Stück abtrennen.',
      ],
      [
        'Lehne',
        'Die Lehne außen mit Rinde stehen lassen, innen hohl schneiden und oben rund auslaufen lassen. Zum Schluss alles mit der Fächerscheibe glätten.',
      ],
    ],
    schwellenstufen: [
      [
        'Schwellen',
        'Von unten nach oben setzen: jede Schwelle auf Schotter, die nächste einen Tritt weiter hinten. Zwei Eisen durch jede halten sie im Boden.',
      ],
      [
        'Tritte',
        'Die Tritte hinter den Schwellen mit Schotter füllen, stampfen und mit Kies abdecken, einen Finger tiefer als das Holz.',
      ],
      [
        'Wangen',
        'Links und rechts Erde anböschen, andrücken und bepflanzen. Die Wurzeln halten die Böschung besser als jedes Brett.',
      ],
    ],
    hohlstamm: [
      [
        'Stamm',
        'Den weichen Kern mit Stechbeitel und Kettensäge ausräumen, bis festes Holz kommt. Unten drei Löcher bohren, damit Wasser abläuft.',
      ],
      [
        'Erde',
        'Unten eine Handbreit Kies oder Scherben, darauf magere Kräutererde. Sie steht zwei Finger unter dem Rand.',
      ],
      [
        'Bepflanzung',
        'Kräuter und Stauden setzen, das Hohe nach hinten, das Hängende an den Rand, und kräftig angießen.',
      ],
    ],
    schwebebank: [
      [
        'Gestell',
        'Vier Rundhölzer paarweise zu Böcken verbinden, aufrichten und den Balken in die Gabeln legen. Vier Bodenhülsen halten alles fest.',
      ],
      [
        'Sitz',
        'Zwei Bohlen mit Baumkante zu Sitz und Rücken verschrauben, die Kanten rund schleifen, damit nichts in den Kniekehlen drückt.',
      ],
      [
        'Seile',
        'Die Seile um den Balken schlingen, vorn und hinten gleich lang einstellen und mit dem ganzen Gewicht zu zweit probesitzen.',
      ],
    ],
    stammlampe: [
      [
        'Fuß stellen',
        'Den Fuß auf eine Platte stellen, das Kabel von unten durch die Bohrung ziehen und die Gewindestange einsetzen.',
      ],
      [
        'Scheiben und Licht',
        'Scheibe um Scheibe in der alten Reihenfolge auffädeln, dazwischen Leuchtband auf schmalen Abstandhaltern. Oben die Mutter versenken.',
      ],
    ],
    wegweiser: [
      [
        'Pfosten',
        'Das Stämmchen schälen, den Fuß ankohlen und 70 cm tief in gestampften Schotter stellen. Beton hält das Wasser am Holz fest.',
      ],
      [
        'Schilder',
        'Die Worte mit dem Brennkolben einbrennen, dann jedes Brett in die Richtung drehen, in die es zeigt, und mit zwei Schrauben festsetzen.',
      ],
    ],
    hackklotz: [
      ['Beine', 'Drei Beine rund hobeln und oben auf Zapfenmaß bringen. Drei stehen auf jedem Boden, vier wackeln.'],
      [
        'Klotz',
        'Die Löcher schräg in die Unterseite bohren, die Beine einleimen und verkeilen. Oben das Hirnholz eben hobeln.',
      ],
      [
        'Reifen',
        'Einen Reifen aus Stahl warm aufziehen. Beim Abkühlen spannt er sich um das Holz und hält es zusammen, wenn es trocknet.',
      ],
    ],
    stirntisch: [
      [
        'Gestell',
        'Vier Beine nach unten schmaler hobeln und mit den Zargen verzapfen. Das Gestell steht, bevor die Platte kommt.',
      ],
      [
        'Rahmen',
        'Vier Bohlen zum Rahmen legen und an den Ecken überblatten. Innen bleibt ein Falz, in dem das Hirnholzfeld liegt.',
      ],
      [
        'Hirnholzfeld',
        'Leisten verleimen, quer in Klötze sägen, jeden zweiten drehen und wieder verleimen. Das Feld liegt mit Luft im Rahmen, es arbeitet.',
      ],
    ],
    kueche: [
      [
        'Unterbau',
        'Unterbau aus Lärche auf Steinfüßen ausrichten, Schrank für Schrank. Ein gemauerter Herd bekommt sein eigenes Fundament.',
      ],
      [
        'Arbeitsplatte und Regal',
        'Die Bohle auflegen, die Öffnungen nach Schablone aussägen und die Schnittkanten satt ölen. Dahinter Regal und, wenn gewünscht, das Dach aufstellen.',
      ],
      [
        'Spüle, Feuer und Gerät',
        'Becken, Kocher und Hahn einsetzen und anschließen, das Stirnholzbrett in seine Tasche legen, Haken und Gewürze an ihren Platz.',
      ],
    ],
  };
  const phasen = (B, id) => {
    B.phasen = {};
    PHASEN[id].forEach(
      ([n, t], i) => (B.phasen[i + 1] = ['schritt' + (i + 1), n, n.length > 24 ? n.split(' ')[0] : n, t])
    );
  };
  function stamm(K, B, art, L, x = {}) {
    let s = 0;
    for (const q of L) {
      const f = GBSTAMM.fm(q.d, q.l) * (q.n || 1);
      s += f;
    }
    K.phase(1);
    K.fl(
      'Garten',
      `Stammholz ${A[art].name}, ${[...new Set(L.map(q => q.d))].sort((a, b) => b - a).join(' und ')} cm stark`,
      r2(Math.max(0.01, s)),
      'm³'
    );
    B.info = Object.assign(B.info || {}, {
      stamm: L.map(q => Object.assign({ art }, q)),
      fm: r2(s),
      monate: x.cm ? GBSTAMM.trocken(art, x.cm) : 0,
      dicke: x.cm || 0,
      halt: x.halt || '',
      rat: x.rat || '',
    });
  }
  // the edge of a plank as the tree grew: points from x0 to x1 at y, swinging by amp
  const baumkante = (x0, x1, y, amp, k, n = 14) => {
    const L = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      L.push([
        mix(x0, x1, t),
        y + amp * (0.62 * GBHIRNBILD.rausch(t * 2.6 + k * 1.7, k, 3) + 0.38 * GBHIRNBILD.rausch(t * 7 + k, k, 4)),
      ]);
    }
    return L;
  };
  // a whole plank with two natural edges, length l along the frame's x (from −l/2), about b wide
  function bohle(H, F, l, b, z0, z1, k, x = {}) {
    const v = baumkante(-l / 2, l / 2, -b / 2, x.amp || 0.035, k),
      h = baumkante(l / 2, -l / 2, b / 2, x.amp || 0.035, k + 9),
      P = [...v, ...h],
      E = P.map((_, i) => (i === v.length - 1 || i === P.length - 1 ? 'l' : 's'));
    H.platte(Object.assign({ F, P, E, z0, z1, k, stern: [0, 0], fase: 0.004 }, x));
    return P;
  }

  // ================================================================ ways and places ================================================================
  const MUSTER = [
    { id: 'scheiben', name: 'Scheiben', text: 'große und kleine Baumscheiben, gelegt wie ein Puzzle' },
    { id: 'pflaster', name: 'Holzpflaster', text: 'Klötze aus Kantholz im Bogen, stehend verlegt' },
  ];
  const BODENHOLZ = ['robinie', 'eiche', 'laerche'];
  const EHRLICH = {
    robinie: 'Robinie hält im Boden 15 bis 20 Jahre',
    eiche: 'Eiche hält im Boden 8 bis 12 Jahre',
    laerche: 'Lärche hält im Boden 5 bis 8 Jahre',
  };
  function bodenListe(K, B, o, A2, R, G) {
    const art = o.holzart || 'robinie',
      f = (A2 * R.dicht * 0.12) / 0.94;
    K.fl(
      'Garten',
      o.muster === 'pflaster'
        ? `Holzpflaster ${A[art].name} 10 × 10 × 12 cm, Hirnholz oben`
        : `Stammholz ${A[art].name} für Scheiben von 12 cm`,
      r2(f),
      'm³'
    );
    K.fl('Garten', 'Wegesplitt 2/5 als Bett, 5 cm', r2(A2 * 0.05), 'm³');
    K.fl('Garten', 'Schotter 0/32 als Tragschicht, 15 cm', r2(A2 * 0.15), 'm³');
    K.fl('Garten', 'Fugensand, gewaschen', r2(A2 * (1 - R.dicht) * 0.1), 'm³');
    B.info = Object.assign(B.info || {}, {
      hirn: { n: R.n, m2: r1(A2), muster: o.muster || 'scheiben', art },
      stamm: [{ art, d: 30, l: r1(f / 0.0707), was: 'Scheiben von 12 cm, dazu Äste für die kleinen' }],
      fm: r2(f),
      halt: EHRLICH[art],
      rat: 'Nasses Hirnholz mit Moos ist glatt wie Seife. Jedes Frühjahr mit dem Stahlbesen abbürsten und Quarzsand einkehren, am Hang lieber Stein nehmen.',
    });
    void G;
  }
  function belagWeg(K, T0, o, B, C) {
    const rd = o.rand,
      kante = rd !== 'weich',
      R = C.band(kante ? 0.02 : 0.1),
      r = GBHIRN.belag(K, R.P, {
        art: o.holzart,
        muster: o.muster,
        L: C.L,
        b: C.b,
        k: C.k,
        rand: rd,
      }),
      A2 = C.G * C.b;
    B.name = GBWEG.NAME.hirnholz;
    if (kante) {
      const E = GBFORM.band(C.L, C.b + (rd === 'robinie' ? 0.1 : 0.05), {
        natur: C.b / (C.b + 0.1),
        k: C.k,
        kappe: 0,
        weite: C.weite,
      });
      if (rd === 'robinie') {
        const n = GBHIRN.palisade(K, E.l, { k: C.k, aussen: 1 }) + GBHIRN.palisade(K, E.r, { k: C.k + 40, aussen: -1 });
        K.fl('Garten', 'Pflöcke Robinie, gespalten, 40 cm', n, 'Stück');
      } else {
        const m = GBWEG.rand(K, E.l, rd, { k: C.k, aussen: 1 }) + GBWEG.rand(K, E.r, rd, { k: C.k + 40, aussen: -1 });
        GBWEG.randListe(K, m, rd);
      }
      B.bareForm = C.band(0.26, 1, 0.4).P;
    } else B.bareForm = C.band(0).P;
    bodenListe(K, B, o, A2, r);
    B.info.weg = { lang: r1(C.G), breit: C.b };
    return B;
  }
  GBWEG.MEHR.hirnholz = belagWeg;
  GBWEG.MIT_RAND.add('hirnholz');
  GBWEG.NAME.hirnholz = 'Weg aus Hirnholz';
  GBWEG.BELAEGE.push({ id: 'hirnholz', name: 'Hirnholz', text: 'Baumscheiben oder Holzklötze aus eigenem Holz' });
  GBWEG.RAENDER.push({
    id: 'robinie',
    name: 'Spaltholz',
    text: 'gespaltene Robinie, stehend, jede anders hoch',
    wenn: o => !GBWEG.PFLASTER.has(o.belag), // (v65-dinge: paving needs an edge that holds it)
  });
  for (const [id, name, text, o, b] of [
    [
      'hirnholz',
      'Weg aus Baumscheiben',
      'Große und kleine Baumscheiben wie ein Puzzle, Sand und Moos in den Fugen. Bei Nässe glatt.',
      { belag: 'hirnholz', rand: 'weich', muster: 'scheiben' },
      1.2,
    ],
    [
      'holzpflaster',
      'Weg aus Holzpflaster',
      'Klötze mit dem Hirnholz nach oben, im Bogen gesetzt, zwischen gespaltener Robinie.',
      { belag: 'hirnholz', rand: 'robinie', muster: 'pflaster' },
      1.2,
    ],
  ])
    GBWEG.KARTEN.push({ id, name, text, o, f: GBWEG.bogen(b) });
  const WAHL_WEG = [
    Object.assign({ wenn: o => o.belag === 'hirnholz' }, { k: 'muster', name: 'Muster', def: 'scheiben', opt: MUSTER }),
    Object.assign({ wenn: o => o.belag === 'hirnholz' }, holzart(BODENHOLZ, 'robinie')),
  ];
  GBWEG.MEHR_WAHL.push(...WAHL_WEG);

  function platz(K, T0, o, B) {
    const P = GBFORM.umriss(o.f),
      kante = o.rand !== 'weich',
      r = GBHIRN.belag(K, P, { art: o.holzart, muster: o.muster, k: 13, rand: o.rand });
    B.drape = true;
    B.top = 0.1;
    B.bare = true;
    B.bareForm = P;
    if (o.rand === 'robinie') {
      // (anticlockwise: the inside lies to the left)
      const s = GBFORM.inhalt(P, true) < 0 ? 1 : -1,
        n = GBHIRN.palisade(K, P, { k: 13, zu: true, aussen: s });
      K.fl('Garten', 'Pflöcke Robinie, gespalten, 40 cm', n, 'Stück');
    } else if (kante) GBWEG.randListe(K, GBWEG.rand(K, P, o.rand, { zu: true, k: 13, aussen: -1 }), o.rand);
    bodenListe(K, B, o, GBFORM.inhalt(P), r);
    return B;
  }

  // ================================================================ furniture ================================================================
  const KLEIN = {};
  const PASS = { zF: 0 };
  void PASS;
  const kk = (K, o, k, ph) => {
    K.phase(ph || 1);
    return kit(K, { art: o.holzart, zu: o.ober, k, ph: ph || 1 });
  };
  // ---- a bench from a halved log on two short logs laid across, notched to take it ----
  KLEIN.halbstammbank = (K, T0, o, B) => {
    const L = o.w,
      R = 0.2,
      zs = 0.45,
      H = kk(K, o, 3),
      q = L / 2 - 0.34,
      Rf = 0.15;
    for (const s of [-1, 1]) {
      H.teil('Auflager', s > 0 ? 'r' : 'l', 1);
      // sunk a little, flattened below so that it does not roll
      H.strang({
        F: rahmen([s * q, -0.27, Rf - 0.03], Y),
        sec: sec.bohle(Rf, 11 + s, -Rf + 0.03, Rf * 0.98, 'r', 7),
        st: [
          [0, 0.97],
          [0.008, 1],
          [0.532, 1],
          [0.54, 0.97],
        ],
        k: 21 + s,
      });
      K.col(s * q - Rf, s * q + Rf, -0.27, 0.27, 0, 0.3);
    }
    H.teil('Halbstamm', '', 2);
    const br = t => R * (1 + 0.035 * GBHIRNBILD.rausch(t * 3, 2, 5) + 0.05 * (0.5 - t));
    H.strang({
      F: rahmen([-L / 2, 0, zs], X),
      sec: t => sec.bohle(br(t), 5, -br(t), -0.0001, 'r', 9),
      st: [0, 0.004, 0.12, 0.25, 0.37, 0.5, 0.62, 0.75, 0.88, 0.996, 1].map((t, i) => [
        t * L,
        i === 0 || i === 10 ? 0.975 : 1,
      ]),
      k: 4,
    });
    K.col(-L / 2, L / 2, -R, R, 0.2, zs);
    B.top = zs;
    if (o.lehne === 'mit') {
      H.teil('Lehnenpfosten', '', 3);
      for (const s of [-1, 1])
        H.strang({
          F: von([s * q, -R - 0.02, 0.0], [s * q, -R - 0.15, 0.92], Y),
          sec: sec.rund(0.04, 31 + s, 10, 's'),
          st: [
            [0, 1],
            [0.915, 1],
            [0.93, 0.8],
          ],
          k: 33 + s,
        });
      H.teil('Lehne', '', 3);
      const a = Math.atan2(0.13, 0.92),
        F = rahmen([0, -R - 0.065, 0.66], X, [0, Math.cos(a), Math.sin(a)]);
      bohle(H, F, L * 0.94, 0.24, 0.004, 0.044, 41);
      B.top = 0.92;
    }
    H.fertig();
    stamm(
      K,
      B,
      o.holzart,
      [
        { d: 40, l: r1(L + 0.1), was: 'halbiert: eine Hälfte ist die Bank, die andere die nächste' },
        { d: 30, l: 1.1, was: 'zwei Auflager' },
      ],
      {
        rat: 'Frisch bauen geht. Die flache Seite mit 1 cm Gefälle nach vorn legen, damit kein Wasser stehen bleibt.',
        halt: o.holzart === 'robinie' ? '20 Jahre' : o.holzart === 'eiche' ? '15 Jahre' : '10 Jahre',
      }
    );
    K.fl('Garten', 'Holzbauschrauben 8 × 160', o.lehne === 'mit' ? 12 : 4, 'Stück');
    K.fl('Garten', 'Leinöl', 1, 'Stück');
    return B;
  };
  // butterfly keys over a crack: walnut let in across it
  function schwalben(H, x, y, z, w, k) {
    const c = Math.cos(w),
      s = Math.sin(w),
      F = { o: [x, y, 0], u: [c, s, 0], v: [-s, c, 0], w: Z },
      a = 0.055,
      b = 0.026,
      m = 0.011;
    H.platte({
      F,
      P: [
        [-a, -b],
        [0, -m],
        [a, -b],
        [a, b],
        [0, m],
        [-a, b],
      ],
      E: ['s', 's', 's', 's', 's', 's'],
      z0: z - 0.02,
      z1: z + 0.0012,
      art: 'nuss',
      k,
      stern: [0, 0],
      fase: 0.0006,
      breit: 0.3,
    });
  }
  function spalt(H, x0, x1, y0, y1, z, b, k) {
    // a crack that runs out: dark, a finger's breadth where the board ends
    const n = 9,
      A1 = [],
      A2 = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        w = b * (1 - t) ** 0.8 + 0.0008,
        y = mix(y0, y1, t) + 0.018 * GBHIRNBILD.rausch(t * 4, k, 6);
      A1.push([mix(x0, x1, t), y - w / 2]);
      A2.unshift([mix(x0, x1, t), y + w / 2]);
    }
    const P = x1 > x0 ? [...A1, ...A2] : [...A1, ...A2].reverse();
    // (long and bent: quads instead of a star)
    for (let i = 0; i < n; i++) {
      const q = [P[i], P[i + 1], P[2 * n - i], P[2 * n + 1 - i]];
      H.platte({
        F: { o: [0, 0, 0], u: X, v: Y, w: Z },
        P: q,
        z0: z - 0.004,
        z1: z + 0.0007,
        ton: [0.09, 0.075, 0.06],
        fase: 0,
        E: ['s', 's', 's', 's'],
        k,
      });
    }
  }
  // ---- a slab table: one plank from the middle of a trunk, bark edge, cracks held by butterfly keys, on two trestles of squared oak ----
  KLEIN.baumtisch = (K, T0, o, B) => {
    const L = o.w,
      b = o.d,
      zt = 0.75,
      dk = 0.07,
      H = kk(K, o, 7),
      xg = L / 2 - Math.min(0.45, L * 0.22);
    for (const s of [-1, 1]) {
      const n = s > 0 ? 'r' : 'l',
        x = s * xg,
        e = b / 2 - 0.14;
      H.teil('Tischbein', n, 1);
      for (const t of [-1, 1])
        H.strang({
          F: von([x, t * e * 0.62, zt - dk - 0.085], [x, t * (e + 0.02), 0], X),
          sec: sec.kant(0.09, 0.09, 0.06, 0.05),
          k: 50 + s * 3 + t,
        });
      H.teil('Querholz', n, 1);
      H.strang({
        F: rahmen([x, -e, zt - dk - 0.045], Y),
        sec: sec.kant(0.1, 0.09, 0.03, 0.06),
        st: [
          [0, 1],
          [2 * e, 1],
        ],
        k: 60 + s,
      });
      H.strang({
        F: rahmen([x, -e * 0.86, 0.22], Y),
        sec: sec.kant(0.06, 0.09, 0.05, 0.04),
        st: [
          [0, 1],
          [2 * e * 0.86, 1],
        ],
        k: 64 + s,
      });
      K.col(x - 0.06, x + 0.06, -e, e, 0, zt);
    }
    H.teil('Langholz', '', 1);
    H.strang({
      F: rahmen([-xg - 0.12, 0, 0.29], X),
      sec: sec.kant(0.07, 0.1, 0.05, 0.05),
      st: [
        [0, 1],
        [2 * xg + 0.24, 1],
      ],
      k: 70,
    });
    H.teil('Tischplatte', '', 2);
    bohle(H, { o: [0, 0, 0], u: X, v: Y, w: Z }, L, b - 0.06, zt - dk, zt, 71, { ab: 0.1, amp: 0.05 });
    H.teil('Schwalbenschwanz', '', 3);
    spalt(H, L / 2 - 0.004, L * 0.12, 0.02, -0.03, zt, 0.012, 5);
    for (const [x, w] of [
      [L * 0.42, 1.5],
      [L * 0.32, 1.65],
      [L * 0.22, 1.45],
    ])
      schwalben(H, x, 0.02 - 0.05 * (0.5 - x / L), zt, w, 80);
    H.fertig();
    K.col(-L / 2, L / 2, -b / 2, b / 2, zt - dk, zt);
    B.top = zt;
    stamm(
      K,
      B,
      o.holzart,
      [
        {
          d: Math.round(b * 100 + 5),
          l: r1(L + 0.2),
          was: 'die Bohle neben dem Kern ist die Platte, aus dem Rest werden Bänke',
        },
        { d: 25, l: 4, was: 'Kanthölzer für das Gestell' },
      ],
      {
        cm: 8,
        halt: 'draußen 15 Jahre, wenn das Wasser ablaufen kann',
        rat: 'Eine Bohle dieser Breite arbeitet 2 bis 3 cm zwischen Sommer und Winter. Darum sitzt sie in Langlöchern auf dem Gestell.',
      }
    );
    K.fl('Garten', 'Holzbauschrauben 8 × 160', 12, 'Stück');
    if (o.ober === 'oel') K.fl('Garten', 'Hartwachsöl, zwei Anstriche', r1(L * b * 2.2), 'm²');
    return B;
  };
  // ---- a stool turned from the trunk ----
  KLEIN.drechselhocker = (K, T0, o, B) => {
    const H = kk(K, o, 9),
      h = o.h,
      R = o.w / 2 - 0.01;
    H.teil('Hocker', '', 1);
    const prof =
      o.profil === 'sanduhr'
        ? [
            [0, 0.93],
            [0.01, 0.97],
            [0.05, 1],
            [0.1, 0.97],
            [0.22, 0.8],
            [0.36, 0.66],
            [0.5, 0.61],
            [0.64, 0.67],
            [0.78, 0.82],
            [0.88, 0.96],
            [0.93, 1],
            [0.975, 0.985],
            [1, 0.93],
          ]
        : [
            [0, 0.8],
            [0.02, 0.84],
            [0.1, 0.9],
            [0.2, 0.945],
            [0.215, 0.91],
            [0.235, 0.91],
            [0.25, 0.955],
            [0.4, 0.99],
            [0.55, 1],
            [0.7, 0.98],
            [0.76, 0.965],
            [0.775, 0.92],
            [0.795, 0.92],
            [0.81, 0.955],
            [0.92, 0.9],
            [0.98, 0.86],
            [1, 0.82],
          ];
    H.strang({
      F: rahmen([0, 0, 0], Z, Y),
      sec: sec.rund(R, 12, 28, 's', 0.12),
      st: prof.map(([t, m]) => [t * h, m]),
      gedreht: true,
      k: 2,
      bunt: 0.4,
    });
    H.fertig();
    K.col(-R, R, -R, R, 0, h);
    B.top = h;
    K.phase(2);
    K.fl('Garten', 'Hartwachsöl, zwei Anstriche', 0.6, 'm²');
    const d = Math.round(o.w * 100 + 4);
    stamm(K, B, o.holzart, [{ d, l: r1(h + 0.1), was: 'ein Stück aus dem Stamm, mit dem Kern' }], {
      cm: 6,
      halt: '10 bis 15 Jahre, im Winter unter Dach stellen',
      rat: 'Nass drehen und langsam trocknen lassen, die Stirnseiten mit Wachs dicht. Ein Entlastungsschnitt unten hält den Riss oben klein.',
    });
    return B;
  };
  // ---- two sawhorses, three planks ----
  KLEIN.bocktisch = (K, T0, o, B) => {
    const H = kk(K, o, 15),
      L = o.w,
      b = o.d,
      zt = 0.76,
      dk = 0.045,
      xb = L / 2 - Math.min(0.42, L * 0.2);
    for (const s of [-1, 1]) {
      const n = s > 0 ? 'r' : 'l',
        x = s * xb,
        zb = zt - dk;
      H.teil('Bockbein', n, 1);
      for (const t of [-1, 1])
        for (const e of [-1, 1])
          H.strang({
            F: von([x + e * 0.03, t * (b / 2 - 0.13), zb - 0.05], [x + e * 0.17, t * (b / 2 - 0.05), 0], X),
            sec: sec.kant(0.07, 0.05, 0.05, 0.06),
            k: 90 + s * 5 + t * 2 + e,
          });
      H.teil('Bockholm', n, 1);
      H.strang({
        F: rahmen([x, -b / 2 + 0.03, zb - 0.05], Y),
        sec: sec.kant(0.08, 0.1, 0.04, 0.06),
        st: [
          [0, 1],
          [b - 0.06, 1],
        ],
        k: 100 + s,
      });
      H.teil('Bockbrett', n, 1);
      for (const t of [-1, 1])
        H.strang({
          F: rahmen([x - 0.12, t * (b / 2 - 0.09), 0.3], X),
          sec: sec.kant(0.024, 0.09, 0.1, 0.03),
          st: [
            [0, 1],
            [0.24, 1],
          ],
          k: 104 + s + t,
        });
      K.col(x - 0.16, x + 0.16, -b / 2, b / 2, 0, zb);
    }
    const n = Math.max(2, Math.round(b / 0.28)),
      bb = b / n;
    for (let i = 0; i < n; i++) {
      H.teil('Bohle', i, 2);
      bohle(
        H,
        { o: [0.02 * (h2(i, 3) - 0.5), -b / 2 + (i + 0.5) * bb, 0], u: X, v: Y, w: Z },
        L - 0.03 * h2(i, 4),
        bb - 0.016,
        zt - dk,
        zt,
        110 + i * 3,
        { amp: 0.012 }
      );
    }
    H.fertig();
    K.col(-L / 2, L / 2, -b / 2, b / 2, zt - dk, zt);
    B.top = zt;
    stamm(
      K,
      B,
      o.holzart,
      [
        { d: 34, l: r1(L + 0.1), was: `${n} Bohlen, 4,5 cm` },
        { d: 22, l: 3, was: 'Kanthölzer für die Böcke' },
      ],
      {
        cm: 4.5,
        halt: '10 bis 15 Jahre',
        rat: 'Die Bohlen liegen nur auf und werden von unten mit zwei Leisten gehalten. So ist der Tisch in zwei Minuten weggeräumt.',
      }
    );
    K.fl('Garten', 'Holzbauschrauben 6 × 120', 24, 'Stück');
    return B;
  };
  // ---- a seat carved out of one trunk with the chain saw ----
  KLEIN.skulptursitz = (K, T0, o, B) => {
    const H = kk(K, o, 17),
      R = Math.min(o.w, o.d) / 2 - 0.01,
      hs = 0.43,
      ht = o.h;
    H.teil('Sitz', '', 1);
    // the trunk up to the seat, a little hollowed waist
    H.strang({
      F: rahmen([0, 0, 0], Z, Y),
      sec: sec.rund(R, 23, 24, 'r'),
      st: [
        [0, 1.05],
        [0.05, 1.02],
        [0.18, 0.985],
        [0.34, 0.985],
        [hs - 0.02, 1],
        [hs, 0.975],
      ],
      ende: [false, true],
      k: 6,
    });
    H.teil('Lehne', '', 2);
    // what stays standing behind: a shell of the same trunk, its front hollowed out, its top rounded like a leaf
    const b = sec.rund(R, 23, 24, 'r').b,
      schale = t => {
        const w =
            Math.PI *
            (0.31 +
              0.09 * Math.sin(Math.min(1, t * 1.15) * Math.PI) -
              (0.27 * Math.max(0, t - 0.62) ** 1.4) / 0.38 ** 1.4),
          di = mix(0.13, 0.055, t),
          m = 8,
          P = [],
          E = [];
        for (let i = 0; i <= m; i++) {
          const a = -Math.PI / 2 - w + (2 * w * i) / m;
          P.push([Math.cos(a) * R * b(a), Math.sin(a) * R * b(a)]);
          E.push(i < m ? 'r' : 'l');
        }
        for (let i = m; i >= 0; i--) {
          const a = -Math.PI / 2 - w * 0.96 + (2 * w * 0.96 * i) / m;
          P.push([Math.cos(a) * (R - di) * b(a), Math.sin(a) * (R - di) * b(a)]);
          E.push(i > 0 ? 's' : 'l');
        }
        return { P, E, b, R };
      },
      st = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      st.push([(hs - 0.01) * 1 + (ht - hs) * t, 1, 0, -0.07 * t * t]);
    }
    const F = rahmen([0, 0, 0], Z, Y),
      m = 8;
    // (hollow: the kit closes ends as a star – the two ends here are covered by strips)
    H.strang({ F, sec: schale, st, ende: [false, false], k: 6 });
    {
      const q = schale(1),
        s = st[14];
      for (let i = 0; i < m; i++) {
        const P = [q.P[i], q.P[i + 1], q.P[2 * m - i], q.P[2 * m + 1 - i]].map(p => [p[0], p[1] + s[3]]);
        H.platte({
          F: { o: [0, 0, 0], u: X, v: Y, w: Z },
          P,
          z0: s[0] - 0.004,
          z1: s[0] + 0.0005,
          fase: 0,
          k: 6,
          ab: 0.2,
          E: ['s', 's', 's', 's'],
        });
      }
    }
    H.fertig();
    K.col(-R, R, -R, R, 0, hs);
    K.col(-R, R, -R - 0.05, -R + 0.12, hs, ht);
    B.top = ht;
    stamm(
      K,
      B,
      o.holzart,
      [{ d: Math.round(R * 200), l: r1(ht + 0.05), was: 'ein einziges Stück, mit der Kettensäge aus dem Vollen' }],
      {
        halt: o.holzart === 'robinie' ? '20 Jahre' : '12 bis 15 Jahre',
        rat: 'Aus frischem Holz schneiden. Auf drei flache Steine stellen, damit der Fuß abtrocknet.',
      }
    );
    K.fl('Garten', 'Leinöl', 1, 'Stück');
    K.fl('Garten', 'Feldsteine 15 bis 30 cm als Fuß', 3, 'Stück');
    return B;
  };
  // ---- steps of sleepers cut oneself ----
  KLEIN.schwellenstufen = (K, T0, o, B) => {
    const H = kk(K, o, 19),
      n = Math.max(2, Math.round(o.d / 0.38)),
      tr = o.d / n,
      st = 0.16,
      b = 0.2,
      hw = o.w / 2;
    // the bottom step in front (+y), each next one a tread farther back
    for (let i = 0; i < n; i++) {
      const y1 = o.d / 2 - i * tr,
        z1 = (i + 1) * st;
      H.teil('Schwelle', i, 1);
      H.strang({
        F: rahmen([-hw + 0.02 * h2(i, 7), y1 - b / 2, z1 - st / 2], X),
        sec: sec.kant(b, st, 0.02, 0.02),
        st: [
          [0, 0.985],
          [0.006, 1],
          [2 * hw - 0.036, 1],
          [2 * hw - 0.03, 0.985],
        ],
        k: 130 + i,
      });
      if (i > 1) {
        // (on a slope that is the ground itself)
        H.fertig();
        K.phase(1);
        K.teil('Unterbau', i);
        K.box('gel_kies', -hw + 0.06, hw - 0.06, y1 - b - 0.01, y1 - 0.01, 0, z1 - 2 * st, 'x', { cast: false });
      }
      if (i) {
        // (a second one under it carries it: every step rests on wood, not on fill)
        H.teil('Schwelle', 'u' + i, 1);
        H.strang({
          F: rahmen([-hw + 0.03, y1 - b / 2 - 0.01, z1 - st * 1.5], X),
          sec: sec.kant(b, st, 0.03, -0.02),
          st: [
            [0, 1],
            [2 * hw - 0.06, 1],
          ],
          k: 150 + i,
        });
      }
      H.fertig();
      K.phase(2);
      K.teil('Tritt', i);
      const yh = i < n - 1 ? y1 - tr : -o.d / 2;
      if (y1 - b - yh > 0.03)
        K.box('gel_kies', -hw + 0.05, hw - 0.05, yh - (i < n - 1 ? 0.01 : 0), y1 - b + 0.005, 0.0, z1 - 0.012, 'x', {
          cast: false,
        });
      K.walk(-hw, hw, yh, y1, z1);
      K.phase(1);
      K.teil('Eisen', i);
      for (const s of [-1, 1])
        K.pipe('zaunpf', 'z', [s * (hw - 0.22), y1 - b / 2, z1 + 0.001], 0.006, 0.011, { cap: true, seg: 8 });
    }
    // the cheeks: earth banked up at the sides, grown over – a soft slope, blades and a few plants on it
    H.fertig();
    K.phase(3);
    for (const s of [-1, 1]) {
      const bg = s > 0 ? 'r' : 'l',
        S = GBWEG.sammler(),
        nt = 12,
        ns = 6,
        aus = 0.42,
        hoch = (t, q, k) => {
          // up along the steps, falling outwards, a little lumpy
          const z = Math.min(1, Math.max(0, t * 1.12 - 0.03)) * (n * st - 0.03),
            w = 0.5 + 0.5 * Math.cos(Math.min(1, q + 0.1 * (1 - t)) * Math.PI);
          return q >= 1 ? -0.01 : z * w * (1 + 0.1 * GBHIRNBILD.rausch(t * 5, q * 3 + s, k));
        },
        ort = (t, q) => [s * (hw - 0.03 + q * aus * (0.55 + 0.45 * t)), o.d / 2 + 0.06 - t * (o.d + 0.1)],
        pos = [],
        nor = [],
        c = [],
        tri = [];
      for (let i = 0; i <= nt; i++)
        for (let j = 0; j <= ns; j++) {
          const t = i / nt,
            q = j / ns,
            [x, y] = ort(t, q),
            e = 0.02,
            z = hoch(t, q, 61),
            dq = (hoch(t, Math.min(0.999, q + e), 61) - z) / (e * aus),
            g = 0.5 + 0.5 * GBHIRNBILD.rausch(t * 9, q * 6, 63 + s),
            l = Math.hypot(dq, 1.1);
          pos.push(x, y, z);
          nor.push((-dq * s) / l, 0.35 / l, 1 / l);
          c.push(mix(0.085, 0.13, g), mix(0.125, 0.18, g), mix(0.03, 0.045, g));
        }
      for (let i = 0; i < nt; i++)
        for (let j = 0; j < ns; j++) {
          const a = i * (ns + 1) + j,
            b = a + 1,
            d = a + ns + 1,
            e = d + 1;
          if (s > 0) tri.push(a, d, e, a, e, b);
          else tri.push(a, e, d, a, b, e);
        }
      nor.forEach((_, i) => {
        if (i % 3) return;
        const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]);
        nor[i] /= l;
        nor[i + 1] /= l;
        nor[i + 2] /= l;
      });
      const box = [
        s > 0 ? hw - 0.03 : -hw - aus,
        s > 0 ? hw + aus : -hw + 0.03,
        -o.d / 2 - 0.05,
        o.d / 2 + 0.06,
        0,
        n * st,
      ];
      K.netz('weg_lose', {
        pos,
        nor,
        c,
        uv: pos.flatMap((v, i) => (i % 3 < 2 ? [v] : [])),
        tri,
        a: box,
        vol: o.d * n * st * aus * 0.25,
        ph: 3,
        bt: 'Wange',
        bg,
      });
      for (let i = 0; i < 260; i++) {
        const t = h2(i, 71 + s),
          q = h2(i, 73 + s) * 0.96,
          [x, y] = ort(t, q);
        GBWEG.buschel(S, x, y, s * 0.6, h2(i, 75) - 0.5, i * 7 + 13 * s, 0.075, 3);
        // (the blades stand on the slope)
        for (let v = S.pos.length - 3 * 18; v < S.pos.length; v += 3) if (v >= 0) S.pos[v + 2] += hoch(t, q, 61);
      }
      K.netz('weg_lose', { pos: S.pos, nor: S.nor, c: S.c, uv: S.uv, tri: S.tri, a: box, ph: 3, bt: 'Wange', bg });
      K.phase(3);
      K.teil('Wange', bg);
      for (let i = 0; i < 4; i++) {
        const t = 0.25 + i * 0.2,
          [x, y] = ort(t, 0.35 + 0.3 * h2(i, 77 + s));
        K.pflanze(
          ['frauenmantel', 'katzenminze', 'blauschwingel', 'frauenmantel'][i],
          [x, y, hoch(t, 0.45, 61)],
          0.6 + 0.2 * h2(i, 78),
          7400 + i + 10 * s
        );
      }
    }
    K.col(-hw, hw, -o.d / 2 - 0.02, -o.d / 2, 0, n * st - 0.1);
    B.top = n * st;
    const l = o.w * (2 * n - 1);
    stamm(K, B, o.holzart, [{ d: 28, l: r1(l * 1.05), was: `${2 * n - 1} Schwellen 20 × 16 cm` }], {
      halt:
        o.holzart === 'robinie'
          ? '15 bis 20 Jahre im Boden'
          : o.holzart === 'eiche'
            ? '10 bis 15 Jahre im Boden'
            : '6 bis 9 Jahre im Boden',
      rat: 'Alte Bahnschwellen gehören nicht in den Garten: Sie sind mit Teeröl getränkt. Eigene Schwellen kosten nur Arbeit.',
    });
    K.fl('Garten', 'Baustahl 20 mm, 1 m lang, spitz', n * 2, 'Stück');
    K.fl('Garten', 'Wegekies 8/16 für die Tritte', r2(o.w * o.d * 0.25), 'm³');
    K.fl('Garten', 'Schotter 0/32 als Tragschicht, 12 cm', r2(o.w * o.d * 0.12), 'm³');
    return B;
  };
  // ---- a hollow trunk full of herbs and flowers ----
  KLEIN.hohlstamm = (K, T0, o, B) => {
    const H = kk(K, o, 27),
      PFL = ['lavendel', 'frauenmantel', 'erdbeere', 'katzenminze', 'blauschwingel'];
    if (o.lage === 'stehend') {
      const R = Math.min(o.w, o.d) / 2 - 0.02,
        h = o.h,
        s0 = sec.rund(R, 41, 24, 'r', 1.5),
        ri = R * 0.75,
        inn = { P: s0.P.map(p => [p[0] * 0.75, p[1] * 0.75]).reverse(), E: s0.E.map(() => 'l'), b: s0.b, R };
      H.teil('Stamm', '', 1);
      // a rim that is not level: broken, not sawn
      const F = rahmen([0, 0, 0], Z, Y);
      H.strang({
        F,
        sec: s0,
        st: [
          [0, 1.04],
          [0.08, 1],
          [h * 0.6, 0.985],
          [h, 0.97],
        ],
        ende: [false, false],
        k: 3,
      });
      H.strang({
        F,
        sec: { P: inn.P, E: s0.E.map(() => 's'), b: s0.b, R },
        st: [
          [h - 0.2, 0.98],
          [h, 0.97],
        ],
        ende: [false, false],
        gedreht: true,
        k: 3,
        ton: [0.5, 0.46, 0.4],
      });
      for (let i = 0; i < 24; i++) {
        const a = s0.P[i],
          b = s0.P[(i + 1) % 24],
          f = 0.97;
        H.platte({
          F: { o: [0, 0, 0], u: X, v: Y, w: Z },
          P: [a, b, [b[0] * 0.75, b[1] * 0.75], [a[0] * 0.75, a[1] * 0.75]].map(p => [p[0] * f, p[1] * f]),
          z0: h - 0.004,
          z1: h + 0.0005,
          fase: 0,
          k: 3,
          ab: 0.4,
          E: ['s', 's', 's', 's'],
        });
      }
      H.fertig();
      K.phase(2);
      K.teil('Erde');
      K.pipe('erde', 'z', [0, 0, (h - 0.05) / 2], h - 0.05, ri * 0.985, { cap: true, seg: 20, uvm: 0.5 });
      K.phase(3);
      K.teil('Pflanze');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283;
        K.pflanze(
          PFL[i % 5],
          [Math.cos(a) * ri * (i % 2 ? 0.55 : 0.3), Math.sin(a) * ri * (i % 2 ? 0.55 : 0.3), h - 0.055],
          0.75,
          7100 + i
        );
      }
      K.col(-R, R, -R, R, 0, h);
      B.top = h;
    } else {
      const L = o.w,
        R = 0.23,
        zM = R * 0.93,
        auf = 0.1; // how high above the pith it is cut open
      const troege = t => {
        const r = R * (1 + 0.05 * GBHIRNBILD.rausch(t * 3, 6, 5)),
          b = sec.rund(r, 43, 8).b,
          a0 = Math.asin(auf / r),
          P = [],
          E = [],
          m = 14;
        for (let i = 0; i <= m; i++) {
          const a = a0 - (i / m) * (Math.PI + 2 * a0);
          P.push([Math.cos(a) * r * b(a), i === 0 || i === m ? auf : Math.sin(a) * r * b(a)]);
        }
        return { P: P.reverse(), E: P.map((_, i) => (i < m ? 'r' : 'l')), b, R: r, a0 };
      };
      H.teil('Stamm', '', 1);
      const F = rahmen([-L / 2, 0, zM], X),
        T = [0, 0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95, 1],
        ws = 0.05;
      // outside: closed as if whole, but without its flat top; then ends, rims and the hollow
      const ohne = t => {
        const q = troege(t);
        return { P: q.P, E: q.E, b: q.b, R: q.R };
      };
      const seite = (von1, bis1) => {
        // rim strips and the trough's inner walls
        const n = 6;
        for (let i = 0; i < n; i++) {
          const x0 = mix(von1, bis1, i / n),
            x1 = mix(von1, bis1, (i + 1) / n);
          for (const s of [-1, 1]) {
            const y = x => {
              const q = troege((x + L / 2) / L),
                p = s > 0 ? q.P[q.P.length - 1] : q.P[0];
              return p[0];
            };
            const P = [
              [x0, y(x0)],
              [x1, y(x1)],
              [x1, y(x1) - s * ws],
              [x0, y(x0) - s * ws],
            ];
            H.platte({
              F: { o: [0, 0, 0], u: X, v: Y, w: Z },
              P: s > 0 ? P.reverse() : P,
              z0: zM + auf - 0.1,
              z1: zM + auf,
              fase: 0,
              k: 3,
              ab: 0.4,
              breit: 0.5,
              mitte: 0,
              E: ['s', 's', 's', 's'],
            });
          }
        }
      };
      H.strang({
        F,
        sec: ohne,
        st: T.map((t, i) => [t * L, i === 0 || i === T.length - 1 ? 0.985 : 1]),
        k: 3,
        offen: true,
      });
      seite(-L / 2 + 0.09, L / 2 - 0.09);
      for (const s of [-1, 1]) {
        H.teil('Keil', s > 0 ? 'r' : 'l', 1);
        for (const t of [-1, 1])
          H.strang({
            F: rahmen([s * (L / 2 - 0.28) - 0.09, t * 0.17, 0], X),
            sec: {
              P:
                t > 0
                  ? [
                      [-0.06, 0],
                      [0.07, 0],
                      [0.06, 0.09],
                      [0.03, 0.08],
                    ]
                  : [
                      [-0.07, 0],
                      [0.06, 0],
                      [-0.03, 0.08],
                      [-0.06, 0.09],
                    ],
              E: ['l', 'l', 'l', 'l'],
              b: () => 1,
              R: 0.15,
            },
            st: [
              [0, 1],
              [0.18, 1],
            ],
            k: 170 + s + t,
          });
      }
      H.fertig();
      K.phase(2);
      K.teil('Erde');
      K.box('erde', -L / 2 + 0.09, L / 2 - 0.09, -0.17, 0.17, zM + 0.0, zM + auf + 0.004, 'x', { cast: false });
      K.phase(3);
      K.teil('Pflanze');
      const n = Math.round((L - 0.3) / 0.17);
      for (let i = 0; i < n; i++)
        K.pflanze(
          PFL[Math.floor(h2(i, 9) * 5)],
          [-L / 2 + 0.17 + ((i + 0.5) / n) * (L - 0.34), (h2(i, 8) - 0.5) * 0.16, zM + auf],
          0.7 + 0.25 * h2(i, 7),
          7200 + i
        );
      K.col(-L / 2, L / 2, -R, R, 0, zM + auf);
      B.top = zM + auf;
    }
    const st = o.lage === 'stehend';
    stamm(
      K,
      B,
      o.holzart,
      [
        {
          d: st ? Math.round(Math.min(o.w, o.d) * 100) : 46,
          l: r1(st ? o.h : o.w),
          was: 'ein Stamm mit faulem Kern, zum Verbrennen zu schade',
        },
      ],
      {
        halt: '6 bis 10 Jahre, dann wird er selbst zu Erde',
        rat: 'Unten drei Löcher von 2 cm bohren. Ohne sie steht das Wasser, und die Kräuter faulen.',
      }
    );
    K.fl('Garten', 'Pflanzerde, torffrei', r2(st ? 0.6 * o.h * o.w * o.d * 0.5 : 0.03 * o.w), 'm³');
    K.fl('Garten', 'Kräuter und Stauden im Topf', st ? 6 : Math.round((o.w - 0.3) / 0.17), 'Stück');
    return B;
  };
  // ---- a swing seat: half a trunk's plank on ropes under a round beam ----
  KLEIN.schwebebank = (K, T0, o, B) => {
    const H = kk(K, o, 29),
      L = o.w,
      zb = 2.2,
      xs = L / 2 - 0.12,
      sp = o.d / 2 - 0.06,
      b = L - 0.75,
      R = 0.075;
    for (const s of [-1, 1]) {
      const n = s > 0 ? 'r' : 'l';
      H.teil('Stütze', n, 1);
      for (const t of [-1, 1])
        H.strang({
          F: von([s * xs, t * sp, 0], [s * (xs - 0.05), t * 0.06, zb + 0.1], X),
          sec: sec.rund(0.06, 60 + s + t, 12, 's'),
          st: [
            [0, 1.06],
            [1.1, 0.98],
            [Math.hypot(sp - 0.06, zb + 0.1), 0.9], // (v25-sinn: up to the beam, however wide the legs stand)
          ],
          k: 180 + s * 2 + t,
        });
      H.teil('Riegel', n, 1);
      H.strang({
        F: rahmen([s * (xs - 0.02), -sp * 0.66, 0.75], Y),
        sec: sec.rund(0.042, 66 + s, 10, 's'),
        st: [
          [0, 1],
          [sp * 1.32, 1],
        ],
        k: 190 + s,
      });
      K.col(s * xs - 0.08, s * xs + 0.08, -sp, sp, 0, 1.2);
    }
    H.teil('Balken', '', 1);
    H.strang({
      F: rahmen([-L / 2, 0, zb + 0.02], X),
      sec: t => sec.rund(R * (1.06 - 0.12 * t), 70, 14, 's'),
      st: [0, 0.01, 0.3, 0.6, 0.99, 1].map((t, i) => [t * L, i === 0 || i === 5 ? 0.94 : 1]),
      k: 195,
    });
    H.teil('Sitzbohle', '', 2);
    bohle(H, { o: [0, 0.02, 0], u: X, v: Y, w: Z }, b, 0.44, 0.44, 0.495, 75);
    H.teil('Rückenbohle', '', 2);
    const F = rahmen([0, -0.25, 0.76], X, [0, 0.97, 0.24]);
    bohle(H, F, b - 0.06, 0.26, -0.02, 0.02, 77);
    H.teil('Armholz', '', 2);
    for (const s of [-1, 1])
      H.strang({
        F: von([s * (b / 2 - 0.1), -0.2, 0.49], [s * (b / 2 - 0.1), -0.3, 0.9], X),
        sec: sec.kant(0.045, 0.05, 0.05, 0.05),
        k: 78 + s,
      });
    H.fertig();
    // ropes: from the beam to an eye below the seat's front and back
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        K.stab(
          'stab',
          [s * (b / 2 - 0.04), 0, zb - 0.05],
          [s * (b / 2 - 0.05), 0.02 + t * 0.17, 0.47],
          [0.022, 0.022],
          { rund: 7, ph: 3, bt: 'Seil', bg: s + '' + t }
        );
    K.phase(3);
    K.teil('Seil', 'schlinge');
    for (const s of [-1, 1]) K.pipe('stab', 'x', [s * (b / 2 - 0.04), 0, zb + 0.02], 0.05, R + 0.014, { seg: 16 });
    K.col(-b / 2, b / 2, -0.25, 0.24, 0.3, 0.6);
    B.top = zb + 0.12;
    stamm(
      K,
      B,
      o.holzart,
      [
        { d: 45, l: r1(b + 0.1), was: 'Sitz und Rücken, zwei Bohlen nebeneinander' },
        { d: 15, l: r1(L + 4 * 2.4), was: 'Rundhölzer für Gestell und Balken' },
      ],
      {
        cm: 5.5,
        halt: '12 bis 15 Jahre',
        rat: 'Einmal im Jahr an den Seilen rütteln und die Schlingen am Balken um eine Handbreit versetzen.',
      }
    );
    K.fl('Garten', 'Tau, 22 mm, Hanfart, 1.000 kg', 12, 'm');
    K.fl('Garten', 'Bodenhülsen zum Einschrauben, 80 cm', 4, 'Stück');
    return B;
  };
  // ---- a lamp of slices with light between them ----
  KLEIN.stammlampe = (K, T0, o, B) => {
    const H = kk(K, o, 31),
      h = o.h,
      R = o.w / 2 - 0.01,
      n = Math.max(2, Math.round((h - 0.2) / 0.13)),
      fu = 0.022,
      z0 = 0.2,
      dz = (h - z0) / n;
    const S = sec.rund(R, 51, 22, 'r', 1.2),
      F = rahmen([0, 0, 0], Z, Y);
    H.teil('Fuß', '', 1);
    H.strang({
      F,
      sec: S,
      st: [
        [0, 1.03],
        [0.06, 1.01],
        [z0 - fu, 1],
      ],
      ende: [false, true],
      k: 5,
    });
    for (let i = 0; i < n; i++) {
      H.fertig();
      K.phase(2);
      K.teil('Licht', i);
      K.pipe('hirn_licht_x_x', 'z', [0, 0, z0 + i * dz - fu / 2], fu + 0.004, R * 0.72, { seg: 20 });
      H.teil('Scheibe', i, 2);
      H.strang({
        F,
        sec: S,
        st: [
          [z0 + i * dz, 0.985],
          [z0 + i * dz + 0.004, 1],
          [z0 + (i + 1) * dz - fu - 0.005, 1],
          [z0 + (i + 1) * dz - fu, 0.98],
        ],
        ende: [true, true],
        k: 5,
      });
    }
    H.fertig();
    K.col(-R, R, -R, R, 0, h);
    B.top = h;
    stamm(
      K,
      B,
      o.holzart,
      [
        {
          d: Math.round(R * 200),
          l: r1(h + 0.05),
          was: 'ein Stammstück, in Scheiben geschnitten und in derselben Folge wieder gestapelt',
        },
      ],
      {
        halt: '10 Jahre',
        rat: 'Nur Niedervolt (12 V) mit Erdkabel im Schutzrohr. Holz und Leuchtband brauchen Luft, sonst sammelt sich Wasser.',
      }
    );
    K.fl('Garten', 'Leuchtband 12 V, warmweiß, wasserdicht', r1(n * R * 4.6), 'm');
    K.fl('Garten', 'Gewindestange mit Muttern, Edelstahl', 1, 'Stück');
    return B;
  };
  // ---- a signpost ----
  // the signpost's boards: { t: the word burnt in, w: where it points, degrees anticlockwise in the thing's own frame } (gg/gg_hirnholz.js changes them)
  const SCHILDER = [
      { t: 'Bach', w: 28 },
      { t: 'Wald', w: 205 },
      { t: 'Werkstatt', w: 318 },
      { t: 'Feuer', w: 118 },
    ],
    ZAHLWORT = ['keine', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
  // from a saved plan: at most six boards, plain letters, whole degrees
  const schilderOk = L =>
    L.filter(e => e && typeof e.t === 'string' && Number.isFinite(e.w))
      .slice(0, 6)
      .map(e => ({
        t: e.t
          .replace(/[^\p{L}\p{N} .,!?&’'–-]/gu, '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 14),
        w: ((Math.round(e.w) % 360) + 360) % 360,
      }));
  KLEIN.wegweiser = (K, T0, o, B) => {
    const H = kk(K, o, 37),
      h = o.h;
    H.teil('Pfosten', '', 1);
    H.strang({
      F: rahmen([0, 0, 0], [0.012, 0.006, 1], Y),
      sec: t => sec.rund(0.062 * (1.12 - 0.25 * t), 57, 14, 's', 1.6),
      st: [0, 0.03, 0.25, 0.5, 0.75, 0.97, 1].map((t, i) => [
        t * h,
        i === 6 ? 0.8 : 1,
        0.012 * Math.sin(t * 5),
        0.01 * Math.sin(t * 7 + 1),
      ]),
      k: 7,
    });
    const BR = o.schilder || SCHILDER;
    BR.forEach(({ t: text, w }, i) => {
      // (as long as its word asks)
      const l = 0.5 + 0.036 * Math.max(3, text.length);
      const z = h - 0.2 - i * (BR.length > 4 ? 0.19 : 0.23);
      if (z < 0.4) return;
      H.teil('Schild', i, 2);
      const a = (w * Math.PI) / 180,
        u = [Math.cos(a), Math.sin(a), 0],
        n = [-u[1], u[0], 0],
        // a board on edge in front of the post: its width upwards, its thickness outwards
        F = { o: [n[0] * 0.052 - u[0] * 0.13, n[1] * 0.052 - u[1] * 0.13, z], u, v: [0, 0, 1], w: [u[1], -u[0], 0] },
        b = 0.072;
      // (the frame must be right-handed: v × w = u)
      F.w = [F.u[1] * F.v[2] - F.u[2] * F.v[1], F.u[2] * F.v[0] - F.u[0] * F.v[2], 0];
      const P = [
          ...baumkante(0, l - 0.09, -b, 0.012, 60 + i, 7),
          [l, 0.004],
          ...baumkante(l - 0.09, 0, b, 0.012, 70 + i, 7),
        ],
        d0 = -0.052 - 0.026,
        s = F.w[0] * n[0] + F.w[1] * n[1] > 0 ? 1 : -1;
      F.o = [-u[0] * 0.13 + n[0] * 0.057, -u[1] * 0.13 + n[1] * 0.057, z]; // (v25-sinn: let into the post, not before it)
      void d0;
      void s;
      H.platte({
        F,
        P,
        E: P.map((_, j) => (j === P.length - 1 ? 'l' : 's')),
        z0: -0.013,
        z1: 0.013,
        k: 200 + i,
        stern: [l * 0.45, 0],
        fase: 0.002,
      });
      H.fertig();
      // the word, burnt into both sides (its picture: gb_hirn3d.js)
      const T = text ? GBHIRN.wort(text) : null;
      if (!T) return;
      const hh = 0.075,
        ww = hh * T.breit;
      for (const q of [1, -1]) {
        const pos = [],
          nor = [],
          uv = [],
          c = [],
          m = (l - 0.06) / 2;
        for (const [i1, j1] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          // read from left to right on either side
          const x = m + q * (i1 - 0.5) * ww,
            y = (j1 - 0.5) * hh,
            p = GBHIRN.pt({ o: F.o, u: F.u, v: F.v, w: F.w }, x, y, q * 0.0142);
          pos.push(...p);
          nor.push(F.w[0] * q, F.w[1] * q, F.w[2] * q);
          uv.push(T.u0 + (T.u1 - T.u0) * i1, T.v0 + (T.v1 - T.v0) * j1);
          c.push(1, 1, 1);
        }
        K.netz('hirn_wort_x_x', {
          pos,
          nor,
          uv,
          c,
          tri: [0, 1, 2, 0, 2, 3],
          a: [0, 0, 0, 0, z, z],
          ph: 2,
          bt: 'Schild',
          bg: String(i),
        });
      }
    });
    H.fertig();
    K.col(-0.07, 0.07, -0.07, 0.07, 0, h);
    B.top = h;
    stamm(
      K,
      B,
      o.holzart,
      [
        { d: 14, l: r1(h + 0.7), was: 'ein Stämmchen, 70 cm davon im Boden' },
        {
          d: 25,
          l: 0.9,
          was: BR.length === 1 ? 'ein Brett mit Baumkante' : ZAHLWORT[BR.length] + ' Bretter mit Baumkante',
        },
      ],
      {
        cm: 2.6,
        halt: 'Robinie 20 Jahre, Eiche 12, Lärche 8',
        rat: 'Den Fuß nicht einbetonieren. In Schotter gestampft trocknet er ab und hält doppelt so lange.',
      }
    );
    K.fl('Garten', 'Schotter 0/32 zum Einstampfen', 0.05, 'm³');
    K.fl('Garten', 'Holzbauschrauben 6 × 120', 8, 'Stück');
    return B;
  };
  // ---- a chopping block for the kitchen, end grain up, on three legs ----
  function hackklotz(H, x, y, z0, R, hk, zt, ph) {
    H.teil('Klotzbein', '', ph);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      H.strang({
        F: von(
          [x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55, zt - hk + 0.08],
          [x + Math.cos(a) * R * 0.98, y + Math.sin(a) * R * 0.98, z0],
          [Math.cos(a), Math.sin(a), 0]
        ),
        sec: sec.rund(0.036, 80 + i, 12, 's', 0.4),
        st: [
          [0, 0.8],
          [0.12, 1],
          [0.35, 1.05],
          [zt - hk + 0.07 - z0, 0.8],
        ],
        gedreht: true,
        k: 210 + i,
      });
    }
    H.teil('Klotz', '', ph + 1);
    H.strang({
      F: rahmen([x, y, zt - hk], Z, Y),
      sec: sec.rund(R, 85, 28, 's', 0.12),
      st: [
        [0, 0.95],
        [0.012, 0.99],
        [0.05, 1],
        [hk - 0.05, 1],
        [hk - 0.01, 0.985],
        [hk, 0.955],
      ],
      gedreht: true,
      k: 9,
    });
  }
  KLEIN.hackklotz = (K, T0, o, B) => {
    const H = kk(K, o, 39),
      R = o.w / 2 - 0.02,
      zt = o.h,
      hk = 0.26;
    hackklotz(H, 0, 0, 0, R, hk, zt, 1);
    H.fertig();
    // a band of steel keeps it from splitting
    K.phase(3);
    K.teil('Stahlband');
    K.pipe('ofen', 'z', [0, 0, zt - hk * 0.42], 0.035, R * 1.012 + 0.003, { seg: 28 });
    K.col(-R, R, -R, R, 0, zt);
    B.top = zt;
    stamm(
      K,
      B,
      o.holzart,
      [
        { d: Math.round(o.w * 100), l: 0.35, was: 'eine Scheibe von 26 cm, Hirnholz oben' },
        { d: 18, l: 0.7, was: 'drei Beine' },
      ],
      {
        cm: 10,
        halt: 'ein Leben lang, wenn er unter Dach steht und geölt wird',
        rat: 'Auf Hirnholz bleibt die Klinge scharf: Sie fährt zwischen die Fasern. Mit Speiseöl satt einlassen, nie nass stehen lassen.',
      }
    );
    K.fl('Garten', 'Randband aus Stahl, 35 × 3 mm, als Reifen', r1(2 * Math.PI * R), 'm');
    return B;
  };
  // ---- a table with an end-grain field in a frame ----
  KLEIN.stirntisch = (K, T0, o, B) => {
    const H = kk(K, o, 43),
      a0 = 0.055,
      rb = 0.12,
      zt = 0.75,
      dk = 0.045,
      // (a chess board has eight by eight fields, whatever the table's size)
      schach = o.bild === 'schach',
      nx = schach
        ? 8 * Math.max(1, Math.round((o.w - 2 * rb) / (o.d - 2 * rb)))
        : Math.max(4, Math.round((o.w - 2 * rb) / a0)),
      ny = schach ? 8 : Math.max(4, Math.round((o.d - 2 * rb) / a0)),
      a = (o.w - 2 * rb) / nx,
      b = (o.d - 2 * rb) / ny,
      hw = o.w / 2,
      hd = o.d / 2;
    H.teil('Tischbein', '', 1);
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        H.strang({
          F: rahmen([s * (hw - 0.09), t * (hd - 0.09), 0], Z, Y),
          sec: sec.kant(0.07, 0.07, 0.05 * s, 0.05 * t),
          st: [
            [0, 0.72],
            [zt - dk - 0.1, 1],
            [zt - dk, 1],
          ],
          k: 220 + s * 2 + t,
        });
        K.col(s * (hw - 0.09) - 0.04, s * (hw - 0.09) + 0.04, t * (hd - 0.09) - 0.04, t * (hd - 0.09) + 0.04, 0, zt);
      }
    H.teil('Zarge', '', 1);
    for (const t of [-1, 1])
      H.strang({
        F: rahmen([-hw + 0.1, t * (hd - 0.085), zt - dk - 0.045], X),
        sec: sec.kant(0.025, 0.09, 0.1, 0),
        st: [
          [0, 1],
          [o.w - 0.2, 1],
        ],
        k: 230 + t,
      });
    for (const s of [-1, 1])
      H.strang({
        F: rahmen([s * (hw - 0.085), -hd + 0.1, zt - dk - 0.045], Y),
        sec: sec.kant(0.025, 0.09, 0.1, 0),
        st: [
          [0, 1],
          [o.d - 0.2, 1],
        ],
        k: 233 + s,
      });
    H.teil('Rahmen', '', 2);
    const F = { o: [0, 0, 0], u: X, v: Y, w: Z },
      Fq = { o: [0, 0, 0], u: Y, v: [-1, 0, 0], w: Z };
    for (const t of [-1, 1])
      H.platte({
        F,
        P: [
          [-hw, -rb / 2],
          [hw, -rb / 2],
          [hw, rb / 2],
          [-hw, rb / 2],
        ].map(p => [p[0], p[1] + t * (hd - rb / 2)]),
        z0: zt - dk,
        z1: zt,
        k: 240 + t,
        breit: 0.34,
      });
    for (const s of [-1, 1])
      H.platte({
        F: Fq,
        P: [
          [-hd + rb, -rb / 2],
          [hd - rb, -rb / 2],
          [hd - rb, rb / 2],
          [-hd + rb, rb / 2],
        ].map(p => [p[0], p[1] + s * (hw - rb / 2)]),
        z0: zt - dk,
        z1: zt,
        k: 244 + s,
        breit: 0.34,
      });
    H.teil('Hirnholzfeld', '', 3);
    H.feld({
      F: { o: [0, 0, zt - dk + 0.004], u: X, v: Y, w: Z },
      nx,
      ny,
      a,
      b,
      dick: dk - 0.004 + 0.0006,
      k: 9,
      art2: o.holzart === 'nuss' ? 'eiche' : 'nuss',
      zweit:
        o.bild === 'schach'
          ? (i, j) => (i + j) % 2 === 1
          : o.bild === 'band'
            ? (i, j) =>
                i > 0 && j > 0 && i < nx - 1 && j < ny - 1 && (i === 1 || i === nx - 2 || j === 1 || j === ny - 2)
            : null,
    });
    H.fertig();
    K.col(-hw, hw, -hd, hd, zt - dk, zt);
    B.top = zt;
    stamm(
      K,
      B,
      o.holzart,
      [
        { d: 38, l: 1.4, was: 'Rahmen und Leisten für die Klötze' },
        { d: 20, l: 1.6, was: 'vier Beine' },
      ],
      {
        cm: 5,
        halt: 'viele Jahre auf der Terrasse unter Dach, im Regen nur wenige',
        rat: 'Hirnholz zieht Wasser wie ein Schwamm. Drei Schichten Öl, jede satt, und bei Regen eine Haube darüber.',
      }
    );
    K.fl('Garten', 'Wasserfester Holzleim', 1, 'Stück');
    K.fl('Garten', 'Hartwachsöl, drei Anstriche', r1(o.w * o.d * 3), 'm²');
    return B;
  };

  // ================================================================ the outdoor kitchen ================================================================
  const TIEF = 0.66,
    ZA = 0.9, // worktop
    DA = 0.055;
  // a module stands in a frame of its own: the point (x, y) on the line of the kitchen, turned by w (0: front to +y)
  function modul(K, H, C, art, o, N) {
    const c = Math.cos(C.w),
      s = Math.sin(C.w),
      P3 = (x, y, z) => [C.x + x * c - y * s, C.y + x * s + y * c, z],
      F = { o: [C.x, C.y, 0], u: [c, s, 0], v: [-s, c, 0], w: Z },
      BU = GBHIRN.bunt(),
      // (what is small and coloured goes into one part: gb_hirn.js bunt)
      bt = (m, a, b, q, x) => {
        const e = { ph: x.ph || 1, bt: x.bt, bg: String(x.bg || N) };
        if (BU.hat(m)) {
          BU.stab(m, P3(...a), P3(...b), q, x.n);
          return BU.fertig(K, e);
        }
        K.stab(m, P3(...a), P3(...b), q, Object.assign(e, x.n ? { n: x.n } : {}));
      },
      ball = (m, c0, r, ph, name) => {
        BU.kugel(m, c0, r);
        BU.fertig(K, { ph, bt: name, bg: String(N) });
      },
      hoch = (m, r, x, y, z0, z1, ph, name, z = {}) => {
        if (BU.hat(m)) {
          BU.zyl(m, z.r2 == null ? r : z.r2, r, P3(x, y, 0), z0, z1, Math.min(14, z.seg || 10));
          return BU.fertig(K, { ph, bt: name, bg: String(N) });
        }
        K.phase(ph);
        K.teil(name, N);
        K.pipe(m, 'z', [...P3(x, y, 0).slice(0, 2), (z0 + z1) / 2], z1 - z0, r, Object.assign({ cap: true }, z));
      },
      hw = C.b / 2, // half its width at the middle
      vf = C.vf || 1, // … at the front (a curve: narrower)
      hf = C.hf || 1, // … at the back
      yv = TIEF / 2,
      yh = -TIEF / 2,
      zk = ZA - DA,
      quer = [c, s, 0],
      tief = [-s, c, 0];
    const breitBei = y => hw * mix(hf, vf, (y - yh) / TIEF);
    // ---- the frame ----
    if (art === 'holz') {
      // a hearth of brick: two cheeks and a back, a slab of steel on top
      K.phase(1);
      const t = 0.115,
        m = 'klinker',
        // v25-sinn: in a curve only as wide as its narrower end – plate and brick stood in the wooden post of the neighbour
        hs = hw * Math.min(1, vf, hf);
      for (const q of [-1, 1])
        bt(m, [q * (hs - t / 2 - 0.01), yh + 0.04, zk / 2], [q * (hs - t / 2 - 0.01), yv - 0.04, zk / 2], [t, zk], {
          bt: 'Herdmauer',
          ph: 1,
        });
      bt(m, [-hw + t, yh + 0.04 + t / 2, zk / 2], [hw - t, yh + 0.04 + t / 2, zk / 2], [t, zk], {
        bt: 'Herdmauer',
        ph: 1,
      });
      bt(
        'ofenstein',
        [-hw + t, (yv + yh) / 2 + 0.05, 0.43],
        [hw - t, (yv + yh) / 2 + 0.05, 0.43],
        [TIEF - 0.19, 0.06],
        { bt: 'Feuerboden', ph: 1 }
      );
      // a sheet of steel on spacers between the brick and the wood beside it
      for (const q of [-1, 1])
        bt(
          'zink',
          [q * (hw - 0.004), yh + 0.02, zk / 2 + 0.02],
          [q * (hw - 0.004), yv - 0.02, zk / 2 + 0.02],
          [0.002, zk - 0.04],
          { bt: 'Schutzblech', ph: 1 }
        );
      // embers and logs, wood to dry below
      bt('glut', [-0.17, 0, 0.475], [0.17, 0, 0.475], [0.26, 0.03], { bt: 'Feuer', ph: 3 });
      H.teil('Scheit', N, 3);
      for (let i = 0; i < 3; i++) {
        // (v25-sinn: they lie in the embers and across each other)
        const a = P3(-0.17 + 0.02 * i, -0.09 + i * 0.085, 0.505 + (i === 1 ? 0.03 : 0)),
          b = P3(0.17, -0.04 + i * 0.035, 0.505 + (i === 1 ? 0.045 : 0));
        H.strang({
          F: von(a, b, Z),
          sec: sec.keil(0.07, i, 0.3, 2.2, 0, 'r'),
          k: 300 + i,
          art: 'buche',
          zu: 'roh',
          ton: [0.5, 0.42, 0.36],
        });
      }
      // (v25-sinn: a stack – each row in the hollows of the one below, on the ground; three columns had stood apart, their upper logs in the air)
      const nu = Math.max(3, Math.floor((2 * Math.min(hw * vf, hw) - 2 * t - 0.03) / 0.086));
      for (let i = 0; i < 2 * nu - 1; i++) {
        const o1 = i >= nu,
          x = -((nu - 1) * 0.086) / 2 + (i - (o1 ? nu : 0)) * 0.086 + (o1 ? 0.043 : 0),
          z = 0.036 + (o1 ? 0.062 : 0);
        H.strang({
          F: von(P3(x, yh + 0.2, z), P3(x + 0.01, yv - 0.07 - 0.03 * h2(i, 3), z), Z),
          sec: sec.keil(0.085, i * 3, 0.2 + i, 1.9 + i, 0, 'r'),
          k: 310 + i,
          art: 'buche',
          zu: 'roh',
          st: [
            [0, 1],
            [0.34 + 0.02 * h2(i, 4), 1],
          ],
        });
      }
      H.fertig();
      // the plate with its two rings, a grate beside; the pipe behind
      bt('ofen', [-hs + 0.01, 0, zk + 0.012], [hs - 0.01, 0, zk + 0.012], [TIEF - 0.03, 0.024], {
        bt: 'Herdplatte',
        ph: 2,
      });
      for (const [x, y, r] of [
        [-hw * 0.42, 0.06, 0.13],
        [hw * 0.42, 0.06, 0.1],
      ])
        for (const f of [1, 0.66, 0.33])
          hoch('stahl', r * f, x, y, zk + 0.024, zk + 0.0255 + (1 - f) * 0.001, 2, 'Herdplatte', { seg: 18 });
      // v25-sinn: under the little roof the pipe goes through it and 50 cm on – it ended a hand's breadth below the boards –, in a sleeve, a sheet of steel
      // below the boards
      const D = o.dachUeber,
        [rx, ry] = P3(0, yh + 0.1, 0),
        zd = D && rx > D.x0 - 0.2 && rx < D.x1 + 0.2 && ry > D.yh - 0.2 && ry < D.yv + 0.2 ? D.z(ry) + 0.27 : 0,
        ze = zd ? zd + 0.5 : 2.35;
      hoch('ofen', 0.065, 0, yh + 0.1, zk + 0.02, ze, 3, 'Rauchrohr', { seg: 16 });
      hoch('ofen', 0.12, 0, yh + 0.1, ze + 0.05, ze + 0.09, 3, 'Rauchrohr', { seg: 16, r2: 0.13 });
      if (zd) {
        hoch('zink', 0.17, 0, yh + 0.1, zd - 0.01, zd + 0.05, 3, 'Dachdurchführung', { seg: 16, r2: 0.09 });
        hoch('zink', 0.19, 0, yh + 0.1, zd - 0.048, zd - 0.042, 3, 'Dachdurchführung', { seg: 16 });
      }
      for (const q of [0, 1, 2]) {
        const w = (q / 3) * 6.283;
        const p = [0.06 * Math.cos(w), yh + 0.1 + 0.06 * Math.sin(w)];
        bt('ofen', [p[0], p[1], ze - 0.02], [p[0] * 1.2, p[1] + 0.012 * Math.sin(w), ze + 0.06], [0.008, 0.008], {
          bt: 'Rauchrohr',
          ph: 3,
          bg: N,
        });
      }
    } else {
      for (const x of [-1, 1])
        for (const y of [-1, 1]) {
          const yy = y > 0 ? yv - 0.075 : yh + 0.075,
            xx = x * (breitBei(yy) - 0.05);
          bt('moebel', [xx, yy, 0.03], [xx, yy, zk], [0.07, 0.07], { bt: 'Eckpfosten', n: quer });
          // a foot of stone under each: the wood stays dry
          bt('platte', [xx - 0.07, yy, 0.015], [xx + 0.07, yy, 0.015], [0.14, 0.03], { bt: 'Fußplatte' });
        }
      for (const y of [yv - 0.075, yh + 0.075]) {
        const b = breitBei(y) - 0.05;
        bt('moebel', [-b, y, zk - 0.05], [b, y, zk - 0.05], [0.035, 0.1], { bt: 'Riegel' });
        bt('moebel', [-b, y, 0.13], [b, y, 0.13], [0.035, 0.07], { bt: 'Riegel' });
      }
      // (v25-sinn: three bearers from front to back under the bottom's slats – the middle ones lay on nothing)
      for (const q of [-1, 0, 1])
        bt(
          'moebel',
          [q * (breitBei(yh + 0.075) - 0.06), yh + 0.075, 0.147],
          [q * (breitBei(yv - 0.075) - 0.06), yv - 0.075, 0.147],
          [0.035, 0.036],
          { bt: 'Riegel' }
        );
      // the bottom of slats, the back and the outer sides of boards with a finger's gap
      for (let i = 0; i < 5; i++) {
        const y = yh + 0.1 + i * ((TIEF - 0.2) / 4);
        bt('moebel', [-breitBei(y) + 0.05, y, 0.177], [breitBei(y) - 0.05, y, 0.177], [0.095, 0.024], {
          bt: 'Bodenbrett',
        });
      }
      for (let i = 0; i < 5; i++)
        bt(
          'moebel',
          [-breitBei(yh) + 0.02, yh + 0.028, 0.16 + i * 0.135 + 0.06],
          [breitBei(yh) - 0.02, yh + 0.028, 0.16 + i * 0.135 + 0.06],
          [0.022, 0.12],
          { bt: 'Rückwand' }
        );
      for (const q of [C.links ? -1 : 0, C.rechts ? 1 : 0])
        if (q)
          for (let i = 0; i < 5; i++)
            bt(
              'moebel',
              [q * (breitBei(yh) - 0.008), yh + 0.02, 0.16 + i * 0.135 + 0.06],
              [q * (breitBei(yv) - 0.008), yv - 0.03, 0.16 + i * 0.135 + 0.06],
              [0.022, 0.12],
              { bt: 'Seitenwand' }
            );
      const b = breitBei(yv - 0.03) - 0.025;
      if (art === 'arbeit' || art === 'ecke') {
        if (art === 'arbeit') {
          // open: a shelf in the middle, crates of potatoes, apples, pots
          for (let i = 0; i < 4; i++) {
            const y = yh + 0.12 + i * 0.13;
            bt('moebel', [-breitBei(y) + 0.05, y, 0.5], [breitBei(y) - 0.05, y, 0.5], [0.11, 0.024], {
              bt: 'Zwischenboden',
            });
          }
          for (const [x, z, k] of [
            [-b * 0.48, 0.19, 0],
            [b * 0.48, 0.19, 1],
          ]) {
            const kb = b * 0.42;
            for (let i = 0; i < 3; i++) {
              const zz = z + 0.035 + i * 0.075;
              bt('kiste', [x - kb, yv - 0.12, zz], [x + kb, yv - 0.12, zz], [0.012, 0.062], { bt: 'Kiste', ph: 3 });
              bt('kiste', [x - kb, yh + 0.18, zz], [x + kb, yh + 0.18, zz], [0.012, 0.062], { bt: 'Kiste', ph: 3 });
              for (const q of [-1, 1])
                bt('kiste', [x + q * kb, yh + 0.18, zz], [x + q * kb, yv - 0.12, zz], [0.012, 0.062], {
                  bt: 'Kiste',
                  ph: 3,
                });
            }
            K.phase(3);
            K.teil('Vorrat', N);
            for (let i = 0; i < 14; i++) {
              const p = P3(
                x + (h2(i, k + 60) - 0.5) * kb * 1.6,
                yh + 0.24 + h2(i, k + 61) * (TIEF - 0.42),
                z + 0.19 + 0.03 * h2(i, k + 62)
              );
              const r = 0.034 + 0.01 * h2(i, 63);
              BU.kugel(
                k ? (i % 3 ? 'tomate' : 'orange') : 'kartoffel',
                p,
                k ? [r, r, r * 0.92] : [r * 1.2, r * 0.9, r * 0.8]
              );
            }
            BU.fertig(K, { ph: 3, bt: 'Vorrat', bg: String(N) });
          }
          for (const [x, r, h1, m] of [
            [-b * 0.62, 0.12, 0.17, 'ofen'],
            [-b * 0.05, 0.1, 0.13, 'stahl'],
            [b * 0.55, 0.13, 0.09, 'ton'],
          ]) {
            hoch(m, r, x, 0.02, 0.512, 0.512 + h1, 3, 'Topf', { seg: 20 });
            if (m !== 'ton') hoch(m, 0.016, x, 0.02, 0.512 + h1, 0.512 + h1 + 0.025, 3, 'Topf', { seg: 8 });
          }
        }
      } else {
        // two leaves of upright boards on ledges
        for (const q of [-1, 1]) {
          const n = 4,
            br = b / n;
          for (let i = 0; i < n; i++) {
            const x = q * (i + 0.5) * br;
            bt('moebel', [x, yv - 0.022, 0.12 + 0.004 * h2(i, 71)], [x, yv - 0.022, zk - 0.02], [br - 0.006, 0.02], {
              bt: 'Türblatt',
              ph: 2,
              n: tief,
            });
          }
          bt('ofen', [q * 0.05, yv - 0.004, 0.58], [q * 0.05, yv - 0.004, 0.7], [0.014, 0.018], { bt: 'Griff', ph: 3 });
        }
      }
    }
    // ---- the worktop: one plank with its bark edge to the front, the grain runs on round what is let in ----
    if (art !== 'holz') {
      const loch = art === 'spuele' ? [-0.21, 0.21, -0.15, 0.2] : art === 'gas' ? [-0.29, 0.29, -0.19, 0.19] : null,
        bv = hw * vf + (C.rechts || C.links ? 0 : 0),
        ueL = C.links ? 0.03 : 0,
        ueR = C.rechts ? 0.03 : 0,
        ab = C.ab || 0,
        // (the wave of the edge runs on from module to module)
        w = x => 0.018 * GBHIRNBILD.rausch((ab + x) * 1.9, 3, 77) + 0.008 * GBHIRNBILD.rausch((ab + x) * 6, 5, 77),
        rand = x => {
          const e = Math.min(1, (hw * vf - Math.abs(x)) / 0.06 + (C.bogen ? 0 : 1));
          return yv + 0.045 + w(x) * Math.max(0, e);
        },
        ton = H.ton(5 + (C.bohle || 0), 0.5),
        teilP = (P, E) =>
          H.platte({
            F,
            P,
            E,
            z0: zk,
            z1: ZA,
            k: 5 + (C.bohle || 0),
            ton,
            ab: ab + 0.3,
            mitte: 0.02,
            breit: TIEF + 0.12,
            fase: loch ? 0 : 0.0,
          });
      H.teil('Arbeitsplatte', N, 2);
      const xL = y => -(hw * mix(hf, vf, (y - yh) / TIEF) + ueL),
        xR = y => hw * mix(hf, vf, (y - yh) / TIEF) + ueR,
        front = (x0, x1, n) => {
          const L = [];
          for (let i = 0; i <= n; i++) {
            const x = mix(x1, x0, i / n);
            L.push([x, rand(x)]);
          }
          return L;
        };
      void bv;
      if (!loch) {
        const f = front(xL(yv + 0.045), xR(yv + 0.045), 12),
          Pp = [[xL(yh - 0.01), yh - 0.01], [xR(yh - 0.01), yh - 0.01], ...f];
        teilP(
          Pp,
          Pp.map((_, i) => (i >= 2 && i < Pp.length - 1 ? 's' : 'l'))
        );
      } else {
        const [a, b2, d0, d1] = loch,
          f = front(xL(yv + 0.045), xR(yv + 0.045), 12),
          PV = [[xL(d1), d1], [xR(d1), d1], ...f];
        teilP([
          [xL(yh - 0.01), yh - 0.01],
          [xR(yh - 0.01), yh - 0.01],
          [xR(d0), d0],
          [xL(d0), d0],
        ]);
        teilP(
          PV,
          PV.map((_, i) => (i >= 2 && i < PV.length - 1 ? 's' : 'l'))
        );
        teilP([
          [xL(d0), d0],
          [a, d0],
          [a, d1],
          [xL(d1), d1],
        ]);
        teilP([
          [b2, d0],
          [xR(d0), d0],
          [xR(d1), d1],
          [b2, d1],
        ]);
      }
      H.fertig();
    }
    if (art === 'spuele') {
      // a basin of steel let in from above, its rim on the wood; the tap on the right; a drainer of slats
      const z = ZA + 0.003,
        tb = 0.17;
      for (const [a, b2, q] of [
        [
          [-0.225, 0.21],
          [0.225, 0.21],
          [0.03, 0.006],
        ],
        [
          [-0.225, -0.16],
          [0.225, -0.16],
          [0.03, 0.006],
        ],
      ])
        bt('stahl', [...a, z], [...b2, z], q, { bt: 'Becken', ph: 3 });
      for (const q of [-1, 1])
        bt('stahl', [q * 0.217, -0.17, z], [q * 0.217, 0.22, z], [0.03, 0.006], { bt: 'Becken', ph: 3 });
      for (const [a, b2] of [
        [
          [-0.208, 0.198],
          [0.208, 0.198],
        ],
        [
          [-0.208, -0.148],
          [0.208, -0.148],
        ],
      ])
        bt('stahl', [...a, ZA - tb / 2], [...b2, ZA - tb / 2], [0.003, tb], { bt: 'Becken', ph: 3 });
      for (const q of [-1, 1])
        bt('stahl', [q * 0.208, -0.148, ZA - tb / 2], [q * 0.208, 0.198, ZA - tb / 2], [0.003, tb], {
          bt: 'Becken',
          ph: 3,
        });
      bt('stahl', [-0.208, 0.025, ZA - tb], [0.208, 0.025, ZA - tb], [0.35, 0.004], { bt: 'Becken', ph: 3 });
      hoch('ofen', 0.025, 0, 0.02, ZA - tb, ZA - tb + 0.004, 3, 'Becken', { seg: 16 });
      hoch('stahl', 0.014, 0, -0.225, ZA, ZA + 0.27, 3, 'Hahn', { seg: 12 });
      for (let i = 0; i < 5; i++) {
        const a0 = Math.PI * (1 - i / 5),
          a1 = Math.PI * (1 - (i + 1) / 5),
          q = a => [0, -0.225 + 0.075 + 0.075 * Math.cos(a), ZA + 0.27 + 0.06 * Math.sin(a)];
        bt('stahl', q(a0), q(a1), [0.022, 0.022], { bt: 'Hahn', ph: 3 });
      }
      bt('stahl', [0.015, -0.225, ZA + 0.09], [0.08, -0.2, ZA + 0.11], [0.012, 0.012], { bt: 'Hahn', ph: 3 });
      hoch('ton', 0.04, hw * 0.78, -0.2, ZA, ZA + 0.1, 3, 'Topf', { r2: 0.032 });
      K.pflanze('blauschwingel', P3(hw * 0.78, -0.2, ZA + 0.1), 0.6, 7300);
    } else if (art === 'gas') {
      bt('ofen', [-0.3, 0, ZA + 0.001], [0.3, 0, ZA + 0.001], [0.4, 0.014], { bt: 'Kochfeld', ph: 3 });
      for (const q of [-1, 1]) {
        hoch('stahl', 0.062, q * 0.145, -0.02, ZA + 0.008, ZA + 0.02, 3, 'Kochfeld', { seg: 20, r2: 0.07 });
        hoch('ofen', 0.04, q * 0.145, -0.02, ZA + 0.02, ZA + 0.03, 3, 'Kochfeld', { seg: 18 });
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * 6.283 + 0.785,
            e = (r, z) => [q * 0.145 + Math.cos(a) * r, -0.02 + Math.sin(a) * r, z];
          bt('ofen', e(0.03, ZA + 0.043), e(0.115, ZA + 0.043), [0.01, 0.01], { bt: 'Kochfeld', ph: 3 });
          bt('ofen', e(0.11, ZA + 0.006), e(0.11, ZA + 0.046), [0.01, 0.01], { bt: 'Kochfeld', ph: 3 });
        }
        hoch('stahl', 0.018, q * 0.07, 0.165, ZA + 0.008, ZA + 0.03, 3, 'Kochfeld', { seg: 14 });
      }
      // a pan stands ready
      hoch('ofen', 0.125, -0.145, -0.02, ZA + 0.048, ZA + 0.09, 3, 'Pfanne', { seg: 16, r2: 0.105, cap: false });
      hoch('ofen', 0.105, -0.145, -0.02, ZA + 0.048, ZA + 0.052, 3, 'Pfanne', { seg: 16 });
      bt('ofen', [-0.24, 0.06, ZA + 0.08], [-0.37, 0.18, ZA + 0.1], [0.022, 0.012], { bt: 'Pfanne', ph: 3 });
    } else if (art === 'arbeit') {
      // the end-grain board let into the plank: it stands a finger's breadth proud and lifts out
      const Fb = { o: P3(-hw * 0.24, 0.05, ZA - 0.002), u: F.u, v: F.v, w: Z };
      H.teil('Stirnholzbrett', N, 3);
      const nx = Math.max(7, Math.round(Math.min(0.46, hw * 1.05) / 0.042)),
        ny = 8;
      H.feld({
        F: Fb,
        nx,
        ny,
        a: 0.042,
        dick: 0.022,
        k: 77,
        art: o.holzart === 'nuss' ? 'eiche' : o.holzart,
        zu: 'oel',
        art2: 'nuss',
        zweit: (i, j) => j === 1 || j === ny - 2,
      });
      // … on it a loaf and the big knife
      H.fertig();
      const zb = ZA + 0.02;
      K.phase(3);
      K.teil('Brot', N);
      ball('brot', P3(-hw * 0.24 - 0.08, 0.06, zb + 0.04), [0.115, 0.075, 0.05], 3, 'Brot');
      bt('stahl', [-hw * 0.24 + 0.06, -0.02, zb + 0.003], [-hw * 0.24 + 0.1, 0.12, zb + 0.003], [0.036, 0.003], {
        bt: 'Messer',
        ph: 3,
      });
      bt('sack', [-hw * 0.24 + 0.1, 0.12, zb + 0.008], [-hw * 0.24 + 0.128, 0.215, zb + 0.008], [0.022, 0.016], {
        bt: 'Messer',
        ph: 3,
      });
      // the knife block: a slanted piece of trunk, end grain up, four handles
      H.teil('Messerblock', N, 3);
      const kx = hw * 0.62,
        ky = -0.12,
        g = [0, 0.34, 0.94],
        FB = von(P3(kx, ky, ZA), P3(kx, ky + 0.0 + g[1] * 0.23, ZA + g[2] * 0.23), tief);
      H.strang({
        F: FB,
        sec: sec.kant(0.1, 0.13, 0.03, 0.04),
        st: [
          [0.0, 1],
          [0.225, 1],
          [0.23, 0.97],
        ],
        ende: [false, true],
        k: 88,
        art: 'nuss',
        zu: 'oel',
      });
      H.fertig();
      for (let i = 0; i < 4; i++) {
        const x = kx - 0.03 + i * 0.02,
          y0 = ky + 0.03 + (i % 2) * 0.035;
        bt(
          'sack',
          [x, y0 + 0.075, ZA + 0.215 - (i % 2) * 0.012],
          [x, y0 + 0.112, ZA + 0.32 - (i % 2) * 0.014],
          [0.013, 0.024],
          { bt: 'Messer', ph: 3 }
        );
      }
    }
    // ---- shelves and hooks behind it ----
    if (o.regal !== 'ohne' && (art === 'arbeit' || art === 'spuele')) {
      const zo = art === 'arbeit' ? 1.86 : 1.62,
        b = breitBei(yh) - 0.06;
      for (const q of [-1, 1])
        bt('moebel', [q * b, yh + 0.075, ZA], [q * b, yh + 0.075, zo], [0.06, 0.06], {
          bt: 'Regalpfosten',
          ph: 2,
          n: quer,
        });
      const ZB = art === 'arbeit' ? [1.32, 1.66] : [1.42];
      H.teil('Regalbrett', N, 2);
      ZB.forEach((z, i) => {
        const Fr = { o: P3(0, yh + 0.13, 0), u: F.u, v: F.v, w: Z };
        bohle(H, Fr, 2 * b + 0.12, 0.2, z, z + 0.032, 90 + i + (C.bohle || 0) * 3, { amp: 0.012 });
      });
      H.fertig();
      for (const z of ZB)
        for (const q of [-1, 1])
          bt('ofen', [q * (b - 0.0), yh + 0.1, z - 0.012], [q * b, yh + 0.2, z - 0.012], [0.03, 0.012], {
            bt: 'Regalpfosten',
            ph: 2,
          });
      // the rail with its hooks and what hangs on them
      const zr = ZB[0] - 0.075;
      bt('ofen', [-b, yh + 0.12, zr], [b, yh + 0.12, zr], [0.012, 0.012], { bt: 'Hakenleiste', ph: 3 });
      const n = art === 'arbeit' ? 5 : 4;
      for (let i = 0; i < n; i++) {
        const x = -b * 0.82 + (i / (n - 1)) * b * 1.64,
          y = yh + 0.133;
        bt('ofen', [x, y, zr + 0.008], [x, y, zr - 0.045], [0.005, 0.005], { bt: 'Hakenleiste', ph: 3 });
        const zz = zr - 0.045;
        if (i % 3 === 0) {
          // a pan by its handle
          bt('ofen', [x, y, zz], [x, y, zz - 0.13], [0.018, 0.007], { bt: 'Geschirr', ph: 3 });
          bt('ofen', [x, y - 0.012, zz - 0.21], [x, y + 0.012, zz - 0.21], [0.17, 0.17], { bt: 'Geschirr', ph: 3 });
          const L = K.P[K.P.length - 1];
          L.rund = 22;
        } else {
          // ladle, skimmer, wooden spoon
          bt(i % 2 ? 'stahl' : 'stiel', [x, y, zz], [x, y + 0.004, zz - 0.2], [0.011, 0.006], {
            bt: 'Geschirr',
            ph: 3,
          });
          K.phase(3);
          K.teil('Geschirr', N);
          if (i % 2) K.ball('stahl', P3(x, y + 0.006, zz - 0.225), 0.032, 1.15, 0);
          else ball('stiel', P3(x, y + 0.006, zz - 0.225), [0.026, 0.012, 0.04], 3, 'Geschirr');
        }
      }
      // on the boards: spices in jars with wooden lids, bowls, oil, a stack of plates
      ZB.forEach((z, r) => {
        const zz = z + 0.032,
          m = Math.floor((2 * b - 0.1) / 0.085);
        for (let i = 0; i < m; i++) {
          const x = -b + 0.09 + i * 0.085,
            v = h2(i + r * 17, 95 + N * 3),
            y = yh + 0.125 + 0.02 * (h2(i, 96) - 0.5);
          if (r === 0) {
            if (v < 0.18) continue;
            hoch(
              ['tomate', 'orange', 'mulch', 'blattgrau', 'stroh', 'ton'][Math.floor(v * 5.99)],
              0.029,
              x,
              y,
              zz,
              zz + 0.062,
              3,
              'Gewürzglas',
              { seg: 12 }
            );
            hoch('stiel', 0.031, x, y, zz + 0.062, zz + 0.08, 3, 'Gewürzglas', { seg: 12 });
          } else if (i % 3 === 0)
            hoch(v > 0.5 ? 'tasse' : 'ton', 0.075, x + 0.02, y, zz, zz + 0.05 + 0.05 * v, 3, 'Geschirr', {
              seg: 18,
              r2: v > 0.5 ? 0.075 : 0.045,
            });
          else if (i % 3 === 2 && v > 0.3) hoch('tonne', 0.03, x, y, zz, zz + 0.2, 3, 'Geschirr', { seg: 12 });
        }
      });
    }
    // what stops the walker (its box turned with it)
    K.C.push([-hw, hw, yh, yv + 0.04, 0, ZA, { x: C.x, y: C.y, w: (C.w * 180) / Math.PI }]);
  }
  // where the modules stand: [{ x, y, w, b (width), … }] and which they are
  function reihe(T0, o) {
    const L = [],
      f = o.feuer === 'holz' ? 'holz' : 'gas';
    if (T0.form2 === 'einzeln') return { L: [{ x: 0, y: 0, w: 0, b: o.w, links: true, rechts: true }], A: [o.modul] };
    let Ar;
    const folge = n =>
      n <= 2
        ? ['arbeit', f]
        : n === 3
          ? ['spuele', 'arbeit', f]
          : n === 4
            ? ['spuele', 'arbeit', f, o.feuer === 'beide' ? 'holz' : 'arbeit']
            : [
                'spuele',
                'arbeit',
                f,
                'arbeit',
                o.feuer === 'beide' ? 'holz' : 'spuele',
                'arbeit',
                'arbeit',
                'arbeit',
              ].slice(0, n);
    if (T0.form2 === 'gerade') {
      const n = Math.max(2, Math.round(o.w / 0.92)),
        b = o.w / n;
      for (let i = 0; i < n; i++)
        L.push({ x: -o.w / 2 + (i + 0.5) * b, y: 0, w: 0, b, ab: i * b, links: i === 0, rechts: i === n - 1 });
      Ar = folge(n);
      if (o.feuer === 'beide' && n === 3) Ar = ['arbeit', 'gas', 'holz'];
      if (o.feuer === 'beide' && n === 2) Ar = ['arbeit', 'gas'];
    } else if (T0.form2 === 'ecke') {
      const n = Math.max(1, Math.round((o.w - TIEF) / 0.92)),
        m = Math.max(1, Math.round((o.d - TIEF) / 0.92)),
        b = (o.w - TIEF) / n,
        c = (o.d - TIEF) / m,
        y0 = -o.d / 2 + TIEF / 2,
        x1 = o.w / 2 - TIEF / 2;
      for (let i = 0; i < n; i++) L.push({ x: -o.w / 2 + (i + 0.5) * b, y: y0, w: 0, b, ab: i * b, links: i === 0 });
      L.push({ x: x1, y: y0, w: 0, b: TIEF, ab: n * b, rechts: true, eck: true });
      for (let j = 0; j < m; j++)
        L.push({
          x: x1,
          y: y0 + TIEF / 2 + (j + 0.5) * c,
          w: Math.PI / 2,
          b: c,
          ab: j * c,
          bohle: 1,
          rechts: j === m - 1,
        });
      const F = folge(n + m).slice();
      Ar = [...F.slice(0, n), 'ecke', ...F.slice(n, n + m)];
    } else {
      // round a circle whose middle lies before the kitchen: the cook stands in it
      const h = TIEF / 2,
        ext = R => R + h - (R - h) * Math.cos(Math.asin(Math.min(1, o.w / 2 / (R + h))));
      let a = o.w / 2 - h + 0.02,
        b = 30;
      for (let i = 0; i < 40; i++) {
        const m = (a + b) / 2;
        if (ext(m) > o.d) a = m;
        else b = m;
      }
      const R = (a + b) / 2,
        al = Math.asin(Math.min(1, o.w / 2 / (R + h))),
        n = Math.max(3, Math.round((2 * al * R) / 0.86)),
        st = (2 * al) / n,
        yC = -o.d / 2 + R + h,
        b0 = 2 * R * Math.tan(st / 2);
      for (let i = 0; i < n; i++) {
        const w = -al + (i + 0.5) * st;
        L.push({
          x: Math.sin(w) * R,
          y: yC - Math.cos(w) * R,
          w,
          b: b0,
          vf: (R - h) / R,
          hf: (R + h) / R,
          ab: i * b0,
          links: i === 0,
          rechts: i === n - 1,
          bogen: true,
        });
      }
      Ar = folge(n);
    }
    return { L, A: Ar };
  }
  // the roof on two posts behind the kitchen: its edges and how high its beams lie at y
  function dachMass(T0, L) {
    const G = L.filter(C => Math.abs(C.w) < 1e-6 || C.bogen),
      x0 = Math.min(...G.map(C => C.x - C.b / 2)) - 0.25,
      x1 = Math.max(...G.map(C => C.x + C.b / 2)) + 0.25,
      yk = Math.min(...G.map(C => C.y)) - TIEF / 2,
      yp = yk - 0.12,
      tan = Math.tan((9 * Math.PI) / 180),
      zP = 2.3;
    return {
      x0,
      x1,
      yp,
      yv: yp + (T0.form2 === 'bogen' ? 2.1 : 1.75),
      yh: yp - 0.55,
      tan,
      zP,
      z: y => zP + (y - yp) * tan,
    };
  }
  function kueche(K, T0, o, B) {
    const { L, A: Ar } = reihe(T0, o),
      H = kk(K, o, 47),
      // v25-sinn: the little roof over it, known before the stove gets its pipe
      D = o.dach2 === 'mit' ? dachMass(T0, L) : null,
      R = Ar.flatMap((a, i) => {
        const C = L[i];
        return a === 'holz' && D
          ? [[C.x + Math.sin(C.w) * (TIEF / 2 - 0.1), C.y - Math.cos(C.w) * (TIEF / 2 - 0.1)]]
          : [];
      });
    L.forEach((C, i) => modul(K, H, C, Ar[i], D ? { ...o, dachUeber: D } : o, i + 1));
    H.fertig();
    B.top = o.regal !== 'ohne' && Ar.some(a => a === 'arbeit' || a === 'spuele') ? 1.86 : ZA;
    if (Ar.includes('holz')) B.top = 2.44;
    const nH = Ar.filter(a => a !== 'holz').length,
      lauf = r1(L.reduce((s, C, i) => s + (Ar[i] === 'holz' ? 0 : C.b), 0));
    // ---- a roof on two posts: they stand behind the kitchen, the beams reach forward, braces hold them ----
    if (D) {
      const { x0, x1, yp, yv, yh, tan, zP, z: zB } = D,
        // (posts, beams and purlins keep a hand's breadth from the hot pipe)
        weg = (v, k, m) => R.reduce((q, p) => (Math.abs(q - p[k]) < m ? p[k] + (q < p[k] ? -m : m) : q), v);
      const px = [weg(x0 + 0.45, 0, 0.26), weg(x1 - 0.45, 0, 0.26)];
      for (const [i, x] of px.entries()) {
        K.phase(2);
        K.teil('Dachpfosten', i);
        K.box('holz', x - 0.07, x + 0.07, yp - 0.07, yp + 0.07, 0.06, zP, 'z');
        K.box('stahl', x - 0.05, x + 0.05, yp - 0.05, yp + 0.05, 0, 0.06, 'x');
        K.col(x - 0.07, x + 0.07, yp - 0.07, yp + 0.07, 0, zP);
        const Q = { ph: 2 };
        K.stab(
          'holz',
          [x, yh, zB(yh) + 0.08],
          [x, yv, zB(yv) + 0.08],
          [0.1, 0.16],
          Object.assign({ bt: 'Kragbalken', bg: String(i) }, Q)
        );
        // the braces: forward the long one that carries, back the short one
        K.stab(
          'holz',
          [x, yp + 0.04, 1.35],
          [x, yp + 0.95, zB(yp + 0.95) + 0.01],
          [0.08, 0.1],
          Object.assign({ bt: 'Dachstrebe', bg: i + 'v' }, Q)
        );
        K.stab(
          'holz',
          [x, yp - 0.04, 1.85],
          [x, yp - 0.42, zB(yp - 0.42) + 0.01],
          [0.08, 0.1],
          Object.assign({ bt: 'Dachstrebe', bg: i + 'h' }, Q)
        );
      }
      const np = 5;
      for (let i = 0; i < np; i++) {
        const y = weg(mix(yh + 0.06, yv - 0.06, i / (np - 1)), 1, 0.23),
          z = zB(y) + 0.16;
        K.stab('holz', [x0, y, z + 0.04], [x1, y, z + 0.04], [0.06, 0.08], { ph: 2, bt: 'Pfette', bg: String(i) });
      }
      K.phase(3);
      K.teil('Dachschalung');
      const nb = Math.round((yv - yh + 0.1) / 0.16);
      for (let i = 0; i < nb; i++) {
        const y = yh - 0.05 + (i + 0.5) * ((yv - yh + 0.1) / nb),
          z = zB(y) + 0.24;
        K.stab('moebel', [x0 - 0.05, y, z + 0.012], [x1 + 0.05, y, z + 0.012], [(yv - yh + 0.1) / nb - 0.004, 0.024], {
          ph: 3,
          bt: 'Dachschalung',
          n: [0, -Math.sin(Math.atan(tan)), Math.cos(Math.atan(tan))],
        });
      }
      K.phase(3);
      K.teil('Dachdeckung');
      K.prism('dach_blech', 'x', x0 - 0.09, x1 + 0.09, [
        [yh - 0.1, zB(yh - 0.1) + 0.266],
        [yv + 0.09, zB(yv + 0.09) + 0.266],
        [yv + 0.09, zB(yv + 0.09) + 0.276],
        [yh - 0.1, zB(yh - 0.1) + 0.276],
      ]);
      B.top = zB(yv) + 0.3;
      B.first = r2(B.top);
      B.roofRect = [x0 - 0.09, x1 + 0.09, yh - 0.1, yv + 0.09];
      K.phase(2);
      K.holz('Garten', 'Küchendach: Pfosten', [14, 14], 2.3, 2);
      K.holz('Garten', 'Küchendach: Kragbalken', [10, 16], r1(yv - yh), 2);
      K.holz('Garten', 'Küchendach: Streben', [8, 10], 1.4, 4);
      K.holz('Garten', 'Küchendach: Pfetten', [6, 8], r1(x1 - x0), np);
      K.fl('Garten', 'Pfostenträger zum Einbetonieren', 2, 'Stück');
      K.phase(3);
      K.fl('Garten', 'Dielen Lärche 2,4 cm für das Küchendach', r1((x1 - x0) * (yv - yh)), 'm²');
      K.fl('Garten', 'Stehfalzblech für das Küchendach', r1((x1 - x0) * (yv - yh)), 'm²');
      if (R.length) K.fl('Garten', 'Ofenrohr doppelwandig mit Dachdurchführung und Regenhaube', 1.2, 'm'); // v25-sinn
    }
    // ---- the list ----
    K.phase(1);
    if (nH) {
      K.holz('Garten', 'Küche: Eckpfosten Lärche', [7, 7], 0.85, nH * 4);
      K.fl('Garten', 'Dielen Lärche 2,4 cm für die Küche', r1(nH * 2.1), 'm²');
      K.fl('Garten', 'Gehwegplatten als Füße', nH * 4 * 0.09, 'm²');
    }
    const ah = Ar.filter(a => a === 'holz').length;
    if (ah) {
      K.fl('Garten', 'Klinker und Schamotte für den Herd', ah, 'Satz');
      K.fl('Garten', 'Herdplatte aus Guss mit Ringen, Rauchrohr', ah, 'Satz');
    }
    if (Ar.includes('gas'))
      K.fl(
        'Garten',
        'Gaskochfeld, zwei Flammen, mit Schlauch und Druckminderer',
        Ar.filter(a => a === 'gas').length,
        'Satz'
      );
    if (Ar.includes('spuele'))
      K.fl('Garten', 'Spülbecken aus Edelstahl mit Hahn', Ar.filter(a => a === 'spuele').length, 'Satz');
    if (Ar.includes('arbeit'))
      K.fl('Garten', 'Stirnholzbrett, selbst gemacht', Ar.filter(a => a === 'arbeit').length, 'Stück');
    const bohlen = nH ? [{ d: 75, l: r1(lauf + 0.2), was: 'eine Bohle, 5,5 cm, mit Baumkante nach vorn' }] : [];
    stamm(K, B, o.holzart, [...bohlen, { d: 24, l: r1(1.2 * L.length), was: 'Regalbretter und Messerblock' }], {
      cm: nH ? 5.5 : 3,
      halt: o.dach2 === 'mit' ? '20 Jahre und mehr unter dem Dach' : '8 bis 12 Jahre, mit Haube im Winter länger',
      rat: Ar.includes('gas')
        ? 'Die Gasflasche braucht unten eine Öffnung von zwei Handflächen: Gas ist schwerer als Luft und sammelt sich am Boden.'
        : 'Rauch zieht vom Haus und von den Nachbarn weg. Zwischen Herd und Holz sitzt ein Blech mit einem Finger Luft dahinter.',
    });
    phasen(B, 'kueche');
    B.info.module = Ar;
    B.info.platz = L.map((C, i) => ({ a: Ar[i], x: r2(C.x), y: r2(C.y), w: r2(C.w) })); // natur-geniessen: where one stands to cook, to wash one's hands
    B.info.lauf = lauf;
    B.feuer2 = ah > 0;
    return B;
  }

  // ================================================================ the catalogue ================================================================
  const MOEBELHOLZ = ['eiche', 'laerche', 'robinie', 'esche', 'nuss'];
  const G = 'Aus dem eigenen Stamm';
  const typen = (H, KL) => {
    const T = (id, name, text, w, d, h, lim, wahl, gr, x = {}) =>
      Object.assign(
        {
          id,
          name,
          gruppe: G,
          kind: 'klein',
          text,
          def: Object.assign(
            H({ w, d, h, dach: 'flach', neig: 0, ueb: 0, farbe: 'natur', innen: id, regen: false }),
            vorgabe(wahl)
          ),
          gr,
          lim,
          fest: KL,
          wahl,
          hirn: true,
        },
        x
      );
    const FEUER = (def, beide = true) => ({
      k: 'feuer',
      name: 'Kochen mit',
      def,
      opt: [
        { id: 'gas', name: 'Gas', text: 'zwei Flammen, sofort heiß' },
        { id: 'holz', name: 'Holzfeuer', text: 'gemauerter Herd mit Gussplatte' },
        ...(beide ? [{ id: 'beide', name: 'Beides', text: '' }] : []),
      ],
    });
    const DACH2 = def => ({
      k: 'dach2',
      name: 'Dach',
      def,
      opt: [
        { id: 'ohne', name: 'ohne', text: '' },
        { id: 'mit', name: 'auf zwei Pfosten', text: 'ragt über den Koch hinaus' },
      ],
    });
    const REGAL = {
      k: 'regal',
      name: 'Regal',
      def: 'mit',
      opt: [
        { id: 'mit', name: 'mit Haken', text: 'Gewürze, Pfannen, Kellen' },
        { id: 'ohne', name: 'ohne', text: '' },
      ],
    };
    const KH = holzart(['eiche', 'laerche', 'robinie', 'nuss'], 'eiche');
    const f0 = {
      p: [
        [1.7, 0],
        [1.25, 1.25],
        [0, 1.55],
        [-1.35, 1.2],
        [-1.75, 0],
        [-1.2, -1.2],
        [0.1, -1.5],
        [1.35, -1.15],
      ],
      zu: true,
    };
    return [
      T(
        'hirnkueche',
        'Außenküche',
        'Arbeitsplatte aus einer dicken Bohle mit Baumkante, Stirnholzbrett darin eingelassen, Spüle, Feuer, Regal mit Haken.',
        2.8,
        0.7,
        0.9,
        { w: [1.7, 6], d: [0.7, 0.7], h: [0.9, 0.9] },
        [KH, ober('oel'), FEUER('gas'), DACH2('mit'), REGAL],
        [
          ['klein', 1.9, 0.7],
          ['mittel', 2.8, 0.7],
          ['groß', 3.7, 0.7],
        ],
        { form2: 'gerade' }
      ),
      T(
        'hirnkueche-ecke',
        'Außenküche über Eck',
        'Die Küche läuft um die Ecke: kurze Wege, alles in einem Schritt, der Rauch bleibt am Rand.',
        2.5,
        2.5,
        0.9,
        { w: [1.6, 5], d: [1.6, 5], h: [0.9, 0.9] },
        [KH, ober('oel'), FEUER('holz'), DACH2('ohne'), REGAL],
        [
          ['klein', 1.6, 2.5],
          ['mittel', 2.5, 2.5],
          ['groß', 3.4, 2.5],
        ],
        { form2: 'ecke' }
      ),
      T(
        'hirnkueche-bogen',
        'Außenküche im Bogen',
        'Ein runder Platz zum Kochen: Die Platte schwingt um den Koch, alles ist gleich weit weg.',
        3.6,
        1.4,
        0.9,
        { w: [2.6, 6], d: [1, 2.2], h: [0.9, 0.9] },
        [KH, ober('oel'), FEUER('gas'), DACH2('ohne'), REGAL],
        [
          ['klein', 2.8, 1.3],
          ['mittel', 3.6, 1.4],
          ['groß', 4.6, 1.6],
        ],
        { form2: 'bogen' }
      ),
      T(
        'kuechenmodul',
        'Küchenmodul',
        'Ein einzelnes Stück Außenküche zum Anreihen: Arbeitsplatz, Spüle, Gaskocher oder Holzherd.',
        0.9,
        0.7,
        0.9,
        { w: [0.8, 1.2], d: [0.7, 0.7], h: [0.9, 0.9] },
        [
          {
            k: 'modul',
            name: 'Modul',
            def: 'arbeit',
            opt: [
              { id: 'arbeit', name: 'Arbeitsplatz', text: 'mit Stirnholzbrett und Messerblock' },
              { id: 'spuele', name: 'Spüle', text: 'Becken und Hahn' },
              { id: 'gas', name: 'Gaskocher', text: 'zwei Flammen' },
              { id: 'holz', name: 'Holzherd', text: 'gemauert, mit Rauchrohr' },
            ],
          },
          KH,
          ober('oel'),
          REGAL,
        ],
        [
          ['schmal', 0.8, 0.7],
          ['normal', 0.9, 0.7],
          ['breit', 1.2, 0.7],
        ],
        { form2: 'einzeln' }
      ),
      T(
        'hackklotz',
        'Hackklotz auf drei Beinen',
        'Ein Stück Stamm mit dem Hirnholz nach oben: Die Klinge bleibt scharf, das Holz schließt sich wieder.',
        0.5,
        0.5,
        0.82,
        { w: [0.36, 0.7], d: [0.36, 0.7], h: [0.7, 0.95] },
        [holzart(['eiche', 'buche', 'esche', 'nuss'], 'buche'), ober('oel')],
        [
          ['klein', 0.4, 0.4],
          ['mittel', 0.5, 0.5],
          ['groß', 0.62, 0.62],
        ]
      ),
      T(
        'stirntisch',
        'Tisch mit Hirnholzfeld',
        'Ein Rahmen aus Bohlen, darin Klotz an Klotz: Man sieht die Jahresringe von oben, jeder Klotz ein anderer.',
        0.9,
        0.9,
        0.75,
        { w: [0.6, 1.8], d: [0.6, 1.1], h: [0.75, 0.75] },
        [
          holzart(['eiche', 'esche', 'buche', 'nuss', 'laerche'], 'eiche'),
          {
            k: 'bild',
            name: 'Muster',
            def: 'band',
            opt: [
              { id: 'ruhig', name: 'ruhig', text: 'eine Holzart' },
              { id: 'band', name: 'mit Band', text: 'eine dunkle Reihe läuft um' },
              { id: 'schach', name: 'Schach', text: 'acht mal acht Felder, zum Spielen' },
            ],
          },
          ober('oel'),
        ],
        [
          ['Kaffee', 0.7, 0.7],
          ['zu viert', 0.9, 0.9],
          ['lang', 1.6, 0.9],
        ]
      ),
      T(
        'halbstammbank',
        'Bank aus halbem Stamm',
        'Ein Stamm, der Länge nach halbiert, auf zwei kurzen Stücken: unten Rinde, oben die Maserung.',
        1.8,
        0.6,
        0.45,
        { w: [1.2, 3.2], d: [0.6, 0.6], h: [0.45, 0.45] },
        [
          holzart(['laerche', 'eiche', 'robinie'], 'laerche'),
          {
            k: 'lehne',
            name: 'Lehne',
            def: 'ohne',
            opt: [
              { id: 'ohne', name: 'ohne', text: '' },
              { id: 'mit', name: 'mit', text: 'eine Bohle mit Baumkante' },
            ],
          },
          ober('roh'),
        ],
        [
          ['zu zweit', 1.4, 0.6],
          ['zu dritt', 1.8, 0.6],
          ['lang', 2.6, 0.6],
        ]
      ),
      T(
        'baumtisch',
        'Baumtisch',
        'Eine einzige Bohle aus der Stammmitte mit Baumkante. Den Riss halten Schwalbenschwänze aus Nussbaum.',
        2.2,
        0.8,
        0.75,
        { w: [1.4, 3.6], d: [0.6, 1.1], h: [0.75, 0.75] },
        [holzart(MOEBELHOLZ, 'eiche'), ober('oel')],
        [
          ['für vier', 1.6, 0.75],
          ['für sechs', 2.2, 0.8],
          ['für zehn', 3.2, 0.95],
        ]
      ),
      T(
        'bocktisch',
        'Bocktisch',
        'Zwei Böcke, darüber Bohlen: in zwei Minuten aufgebaut, in zwei Minuten weggeräumt.',
        2,
        0.84,
        0.76,
        { w: [1.4, 3], d: [0.56, 1.12], h: [0.76, 0.76] },
        [holzart(['laerche', 'eiche', 'esche'], 'laerche'), ober('roh')],
        [
          ['Werktisch', 1.6, 0.56],
          ['mittel', 2, 0.84],
          ['Festtafel', 3, 0.84],
        ]
      ),
      T(
        'drechselhocker',
        'Gedrechselter Hocker',
        'Aus einem Stammstück gedreht. Oben laufen die Jahresringe um den Kern, ein Riss gehört dazu.',
        0.36,
        0.36,
        0.45,
        { w: [0.28, 0.46], d: [0.28, 0.46], h: [0.38, 0.62] },
        [
          holzart(MOEBELHOLZ, 'esche'),
          {
            k: 'profil',
            name: 'Form',
            def: 'fass',
            opt: [
              { id: 'fass', name: 'Fass', text: 'bauchig mit zwei Rillen' },
              { id: 'sanduhr', name: 'Sanduhr', text: 'schmal in der Mitte' },
            ],
          },
          ober('oel'),
        ],
        [
          ['Hocker', 0.36, 0.36],
          ['Kinderhocker', 0.3, 0.3, 0.38],
          ['hoch', 0.38, 0.38, 0.6],
        ]
      ),
      T(
        'skulptursitz',
        'Sitz aus einem Stamm',
        'Mit der Kettensäge aus einem Stück geschnitten: Der Baum bleibt zu sehen, nur der Platz zum Sitzen ist heraus.',
        0.72,
        0.72,
        1.05,
        { w: [0.55, 0.95], d: [0.55, 0.95], h: [0.85, 1.4] },
        [holzart(['eiche', 'robinie', 'laerche'], 'eiche'), ober('grau')],
        [
          ['schmal', 0.6, 0.6],
          ['mittel', 0.72, 0.72],
          ['Thron', 0.9, 0.9, 1.35],
        ]
      ),
      T(
        'schwellenstufen',
        'Stufen aus Schwellen',
        'Selbst gesägte Schwellen, mit Eisen im Boden gehalten, die Tritte aus Kies. An einen Hang oder Hügel setzen.',
        1.2,
        1.14,
        0.3,
        { w: [0.8, 2.5], d: [0.76, 2.28], h: [0.3, 0.3] },
        [holzart(BODENHOLZ, 'eiche'), ober('grau')],
        [
          ['zwei Stufen', 1.2, 0.76],
          ['drei Stufen', 1.2, 1.14],
          ['fünf Stufen', 1.4, 1.9],
        ]
      ),
      T(
        'hohlstamm',
        'Pflanztrog aus hohlem Stamm',
        'Ein Stamm mit faulem Kern, zum Sägen nichts mehr wert – mit Kräutern darin das Schönste am Weg.',
        1.5,
        0.5,
        0.3,
        { w: [0.5, 2.6], d: [0.5, 0.8], h: [0.3, 0.8] },
        [
          holzart(['eiche', 'esche', 'laerche', 'robinie'], 'eiche'),
          {
            k: 'lage',
            name: 'Lage',
            def: 'liegend',
            opt: [
              { id: 'liegend', name: 'liegend', text: 'als Trog' },
              { id: 'stehend', name: 'stehend', text: 'als hoher Topf' },
            ],
          },
          ober('grau'),
        ],
        [
          ['kurz', 1, 0.5],
          ['mittel', 1.5, 0.5],
          ['lang', 2.2, 0.5],
        ]
      ),
      T(
        'schwebebank',
        'Schaukelbank am Balken',
        'Zwei Bohlen mit Baumkante hängen an Tauen unter einem runden Balken. Zwei Leute haben Platz.',
        2.3,
        1.7,
        2.3,
        { w: [1.9, 3], d: [1.5, 2.1], h: [2.3, 2.3] },
        [holzart(['laerche', 'eiche', 'robinie'], 'robinie'), ober('roh')],
        [
          ['für einen', 1.9, 1.6],
          ['für zwei', 2.3, 1.7],
          ['für drei', 2.8, 1.8],
        ]
      ),
      T(
        'stammlampe',
        'Leuchtender Stamm',
        'Ein Stammstück in Scheiben, dazwischen warmes Licht: am Weg, neben der Bank, auf der Terrasse.',
        0.3,
        0.3,
        0.75,
        { w: [0.2, 0.45], d: [0.2, 0.45], h: [0.45, 1.3] },
        [holzart(['laerche', 'eiche', 'robinie', 'esche'], 'laerche'), ober('grau')],
        [
          ['klein', 0.24, 0.24, 0.5],
          ['mittel', 0.3, 0.3, 0.75],
          ['groß', 0.36, 0.36, 1.2],
        ]
      ),
      T(
        'wegweiser',
        'Wegweiser',
        'Ein geschältes Stämmchen mit bis zu sechs Brettern, deine eigenen Worte eingebrannt.',
        1.3,
        1.3,
        1.9,
        { w: [1.2, 1.6], d: [1.2, 1.6], h: [1.4, 2.3] },
        [holzart(['robinie', 'eiche', 'laerche'], 'robinie'), ober('grau')],
        [
          ['niedrig', 1.3, 1.3, 1.5],
          ['mittel', 1.3, 1.3, 1.9],
          ['hoch', 1.3, 1.3, 2.3],
        ],
        {
          rein: (o, r) => {
            if (Array.isArray(o.schilder)) r.schilder = schilderOk(o.schilder);
          },
        }
      ),
      {
        id: 'hirnplatz',
        name: 'Platz aus Hirnholz',
        gruppe: G,
        kind: 'klein',
        fl: true,
        frei: 'flaeche',
        text: 'Ein runder Sitzplatz aus Baumscheiben oder Holzpflaster, mit der Maus gezeichnet, eingefasst mit gespaltener Robinie.',
        def: Object.assign(
          H({
            w: 3.4,
            d: 3,
            h: 0.1,
            dach: 'pergola',
            neig: 0,
            ueb: 0,
            farbe: 'natur',
            innen: 'hirnplatz',
            regen: false,
          }),
          { muster: 'scheiben', holzart: 'robinie', rand: 'robinie' }
        ),
        gr: [],
        lim: { w: [0.8, 60], d: [0.8, 60], h: [0.1, 0.1] },
        fest: KL,
        form: () => f0,
        zeichen: { fuell: '#b59a78' },
        wahl: [
          { k: 'muster', name: 'Muster', def: 'scheiben', opt: MUSTER },
          holzart(BODENHOLZ, 'robinie'),
          { k: 'rand', name: 'Rand', def: 'robinie', opt: GBWEG.RAENDER },
        ],
      },
    ];
  };
  for (const id of Object.keys(KLEIN)) {
    const f = KLEIN[id];
    KLEIN[id] = (K, T0, o, B) => {
      phasen(B, id);
      return f(K, T0, o, B);
    };
  }
  return {
    typen,
    klein: Object.assign({}, KLEIN, {
      hirnkueche: kueche,
      'hirnkueche-ecke': kueche,
      'hirnkueche-bogen': kueche,
      kuechenmodul: kueche,
      hirnplatz: platz,
    }),
    ganz: {},
    reihe,
    TYPEN: ['hirnkueche', 'hirnkueche-ecke', 'hirnkueche-bogen', 'kuechenmodul', ...Object.keys(KLEIN)],
    GRUPPE: G,
    SCHILDER,
  };
})();
if (typeof window !== 'undefined') window.HIRNHOLZ = HIRNHOLZ;
