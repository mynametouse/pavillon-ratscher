// ===================== echt-bauen: how the winter garden at the gable is built, step by step (GBWGPLAN, pure) =====================
// The WERKPLAN of gbau/gb_wg.js (contract: docs/plans/auftraege/echt-bauen.md): every piece with its name, weight and stack, the things
// needed only for a time (batter boards, holes, formwork, props), and the steps in the order a carpenter works – what is done with the
// numbers of this very building, how one sees that it is right, the usual mistake, tools, hands. Texts for somebody who has never built.
// Times are assumptions; nothing here is a structural calculation.
export const GBWGPLAN = (() => {
  const r3 = v => Math.round(v * 1000) / 1000,
    de = (v, d = 2) => {
      const s = (+v).toFixed(d);
      return (d ? s.replace(/0+$/, '').replace(/\.$/, '') : s).replace('.', ',');
    },
    cm = v => de(v * 100, 0) + ' cm',
    m = v => de(v) + ' m';
  // the box round some parts: [x0, x1, y0, y1, z0, z1]
  function kiste(parts) {
    const k = [9e9, -9e9, 9e9, -9e9, 9e9, -9e9],
      auf = (x, y, z, r = 0) =>
        [x, y, z].forEach((v, i) => {
          k[2 * i] = Math.min(k[2 * i], v - r);
          k[2 * i + 1] = Math.max(k[2 * i + 1], v + r);
        });
    for (const p of parts) {
      if (p.t === 'box') {
        auf(p.a[0], p.a[2], p.a[4]);
        auf(p.a[1], p.a[3], p.a[5]);
      } else if (p.t === 'prism') {
        for (const [b, z] of p.poly) for (const v of [p.a0, p.a1]) p.ax === 'x' ? auf(v, b, z) : auf(b, v, z);
      } else if (p.t === 'stab') {
        auf(...p.von, Math.min(...p.q) / 2);
        auf(...p.bis, Math.min(...p.q) / 2);
      } else if (p.t === 'pipe') {
        const l = p.len / 2,
          q = Math.max(p.r, p.r2 || 0),
          h = p.ax === 'x' ? [l, q, q] : p.ax === 'y' ? [q, l, q] : [q, q, l];
        auf(p.c[0] - h[0], p.c[1] - h[1], p.c[2] - h[2]);
        auf(p.c[0] + h[0], p.c[1] + h[1], p.c[2] + h[2]);
      } else if (p.t === 'ball') auf(...p.c, p.r);
      else if (p.t === 'stein') {
        // echt-bauen gelaende: a stone brings its box along
        auf(p.a[0], p.a[2], p.a[4]);
        auf(p.a[1], p.a[3], p.a[5]);
      }
    }
    return k;
  }
  const LINKS = [-1, 0],
    RECHTS = [1, 0],
    VOR = [0, 1];
  function plan(q) {
    const {
      S,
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
      zP0,
      zP1,
      zB0,
      zS1,
      oP,
      zZ,
      xE,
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
      hausT,
      wirt,
      box,
      prism,
      pipe,
    } = q;
    const T = [],
      BY = new Map();
    const nimm = e => {
      T.push(e);
      BY.set(e.id, e);
    };
    for (const e of S)
      nimm({
        id: e.id,
        name: e.name,
        p: e.p,
        m: e.m,
        mass: e.mass,
        kg: e.kg,
        lager: e.lager,
        ...(e.tuer ? { tuer: e.tuer } : null),
      });
    const ids = re => S.filter(e => re.test(e.id)).map(e => e.id);
    // things needed only for a time
    const hilf = (id, name, lager, p, kg = 4) => {
      nimm({ id, name, p: p.map(e => Object.assign(e, { ph: 0 })), m: p[0].m, mass: null, kg, lager, hilf: true });
      return id;
    };
    const vy = Y(D) + 1.9; // the trestles stand before the front
    const bock = (id, x) =>
      hilf(id, 'Bock', 'klein', [
        box('holz', x - 0.05, x + 0.05, vy - 0.42, vy + 0.42, 0.7, 0.78, 'y'),
        ...[-0.34, 0.34].flatMap(dy =>
          [-0.14, 0.14].map(dx =>
            box('holz', x + dx - 0.025, x + dx + 0.025, vy + dy - 0.025, vy + dy + 0.025, 0, 0.7, 'z')
          )
        ),
      ]);
    bock('bock-1', -0.85);
    bock('bock-2', 0.85);
    hilf(
      'werkholz',
      'Sparren auf den Böcken',
      'holz',
      [box('holz', -1.25, 1.25, vy - 0.04, vy + 0.04, 0.78, 0.9, 'x')],
      11
    );
    const ecken = [
      [-hw, 0.07, -1, 0.35],
      [hw, 0.07, 1, 0.35],
      [-hw, D, -1, 1],
      [hw, D, 1, 1],
    ];
    ecken.forEach(([x, s, sx, sy], i) => {
      const X = x + sx * 0.42,
        YY = Y(s) + (sy === 1 ? 0.42 : 0.1),
        pf = (px, py) => box('holz', px - 0.025, px + 0.025, py - 0.025, py + 0.025, 0, 0.42, 'z');
      hilf('ecke-' + (i + 1), 'Winkelbock', 'bretter', [
        pf(X, YY),
        pf(X - sx * 0.55, YY),
        pf(X, YY - (sy === 1 ? 0.55 : -0.55)),
        box('schal', Math.min(X, X - sx * 0.55), Math.max(X, X - sx * 0.55), YY + 0.025, YY + 0.045, 0.28, 0.38, 'x'),
        box(
          'schal',
          X + (sx > 0 ? 0.025 : -0.045),
          X + (sx > 0 ? 0.045 : -0.025),
          Math.min(YY, YY - (sy === 1 ? 0.55 : -0.55)),
          Math.max(YY, YY - (sy === 1 ? 0.55 : -0.55)),
          0.28,
          0.38,
          'y'
        ),
      ]);
    });
    const zs = 0.385,
      faden = (id, ax, c, len) => hilf(id, 'Schnur', 'klein', [pipe('bl_gelb', ax, c, len, 0.004)], 0.2);
    faden('schnur-1', 'x', [0, Y(D), zs], w + 0.85);
    faden('schnur-2', 'x', [0, Y(0.07), zs], w + 0.85);
    faden('schnur-3', 'y', [-hw, Y(D / 2) + 0.1, zs], D + 0.5);
    faden('schnur-4', 'y', [hw, Y(D / 2) + 0.1, zs], D + 0.5);
    for (const [k, x, s, o] of FU) {
      // the hole: as wide as footing and head together
      const am = k[0] === 'h' || /^[lr]1$/.test(k),
        b = F / 2,
        x0 = Math.min(x - b, o[0]) - 0.02,
        x1 = Math.max(x + b, o[1]) + 0.02,
        s0 = am ? 0.02 : Math.min(s - b, o[2]) - 0.02,
        s1 = Math.max(s + b, o[3]) + 0.02;
      hilf('loch-' + k, 'Loch', 'schuett', [box('sack', x0, x1, Y(s0), Y(s1), 0.012, 0.018)], 0.2);
      const z1 = o[4] + 0.01,
        d = 0.024,
        r = [
          box('schal', o[0] - d, o[1] + d, Y(o[3]), Y(o[3] + d), 0.0, z1, 'x'),
          box('schal', o[0] - d, o[0], Y(o[2]), Y(o[3]), 0.0, z1, 'y'),
          box('schal', o[1], o[1] + d, Y(o[2]), Y(o[3]), 0.0, z1, 'y'),
        ];
      // at the house the strip of foam that stays (gb_wg.js 'trenn') stands in for the fourth board
      if (!am) r.push(box('schal', o[0] - d, o[1] + d, Y(o[2] - d), Y(o[2]), 0.0, z1, 'x'));
      hilf('schal-' + k, 'Schalrahmen', 'bretter', r, 2);
    }
    const haufen = (id, x, y) =>
      hilf(id, 'Aushub', 'schuett', [{ t: 'ball', m: 'erde', c: [x, y, 0.02], r: 0.62, sz: 0.55, det: 2 }], 0.2);
    haufen('haufen-1', -hw - 1.15, Y(D * 0.7));
    haufen('haufen-2', hw + 0.95, Y(D) + 0.7);
    // props: from the posts' upper third down to a peg, to the front (the house stands behind)
    const stuetze = (id, x, s, l) => {
      const y0 = Y(s + 0.05),
        z0 = 1.62,
        y1 = y0 + l;
      hilf(
        id,
        'Stütze',
        'holz',
        [
          prism('holz', 'x', x - 0.03, x + 0.03, [
            [y0, z0],
            [y0, z0 + 0.09],
            [y1 + 0.06, 0.02],
            [y1, 0],
          ]),
          box('holz', x - 0.03, x + 0.03, y1 + 0.02, y1 + 0.07, 0, 0.3, 'z'),
        ],
        5
      );
    };
    if (bruest !== 'offen') {
      stuetze('stuetze-h1', -xH, sW, 1.15);
      stuetze('stuetze-h2', xH, sW, 1.15);
    }
    // (a porch has its posts in the corners)
    const xV = bruest === 'offen' ? hw - 0.05 : xT;
    stuetze('stuetze-v1', -xV, sV, 1.15);
    stuetze('stuetze-v2', xV, sV, 1.15);
    // ---------------------------------------------------------------- moves ----------------------------------------------------------------
    const mitte = id => {
      const k = kiste(BY.get(id).p);
      return [0, 1, 2].map(i => r3((k[2 * i] + k[2 * i + 1]) / 2));
    };
    let G = [],
      zeit = 0;
    const g = (wer, art, an, nn, x = {}) =>
      G.push(Object.assign({ wer, art, an: an.map(r3), n: nn, teil: null, mit: null, dauer: 5, zeit }, x));
    const dann = () => zeit++;
    // one brings a piece (heavy or long: two), sets it
    // (x.stand, x.stand2: where they stand, when the piece cannot be reached from its own side – on a covered roof nobody works from below)
    const bring = (id, wer, nn, mit = null, x = {}) => {
      const an = x.an || mitte(id),
        dazu = Object.assign({}, mit != null ? { mit } : null, x);
      g(wer, 'holen', an, nn, Object.assign({ teil: id, dauer: 3 }, dazu));
      dann();
      g(wer, 'tragen', an, nn, Object.assign({ teil: id, dauer: 4 }, dazu));
      dann();
      g(wer, 'setzen', an, nn, Object.assign({ teil: id, dauer: 3 }, dazu));
      dann();
    };
    const L = [],
      schritt = (id, phase, titel, x, fn) => {
        G = [];
        zeit = 0;
        if (fn) fn();
        L.push(
          Object.assign(
            {
              id,
              nr: L.length + 1,
              phase,
              titel,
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
    // a porch: posts, plates, braces, pairs of rafters at a ridge board, planks across
    function vorbau() {
      const PF = ids(/^pfosten-/),
        KB = ids(/^kopfband-/),
        ZA = ids(/^zange-/),
        vorn = PF.filter(id => id.endsWith(String(oP.length - 1))),
        hoch = m(zR0),
        sei = id => (id.includes('-l') ? LINKS : RECHTS);
      schritt(
        'pfosten',
        'Gerüst',
        `${PF.length} Pfosten aufstellen`,
        {
          was: `Die Pfosten 10 × 10 in die Stahlschuhe stellen und mit je zwei Bolzen festmachen. Alle enden auf ${hoch}. Die beiden am Haus hält je ein Paar Schlüsselschrauben in senkrechten Langlöchern an der Wand, sie tragen aber selbst. Vorn sichert je eine schräge Stütze.`,
          achten:
            'Jeder Pfosten steht in beide Richtungen im Lot. Eine Schnur über die Köpfe zeigt, ob alle gleich hoch sind.',
          fehler:
            'Die Pfosten direkt in den Beton stellen. Dort bleibt Wasser stehen, und nach zehn Jahren sind sie durch.',
          sicher: 'Erst loslassen, wenn die Stütze angeschraubt ist.',
          werkzeug: ['Akkuschrauber', 'Bohrer 12 mm', 'Ringschlüssel', 'Wasserwaage'],
          material: [`${2 * PF.length} Bolzen M12`, '4 Schlüsselschrauben 10 × 120', '2 Latten als Stützen'],
          leute: 3,
          minuten: 120,
          setzt: [...PF, 'stuetze-v1', 'stuetze-v2', 'schlossschrauben'],
        },
        () => {
          for (const id of PF) bring(id, id.includes('-l') ? 0 : 1, sei(id));
          g(2, 'wasserwaage', [hw, Y(sV), 1.2], RECHTS, { dauer: 5 });
          g(0, 'bohren', [-(hw - 0.05), Y(sW + 0.05), 1.55], VOR, { dauer: 5 });
          dann();
          g(0, 'schrauben', [-(hw - 0.05), Y(sW + 0.05), 1.55], VOR, { dauer: 5, teil: 'schlossschrauben' });
          g(1, 'schrauben', [hw - 0.05, Y(sV), 0.2], RECHTS, { dauer: 5 });
        }
      );
      schritt(
        'raehme',
        'Gerüst',
        'Rähme auflegen',
        {
          was: `Links und rechts ein Balken 10 × 12, je ${m(D + VORN - 0.1)} lang, auf die Pfosten. Von oben mit einer langen Schraube und seitlich mit Winkeln verbinden. Darauf ruht später das ganze Dach.`,
          achten: 'Der Abstand der beiden Rähme ist vorn und hinten gleich, die Diagonalen auch.',
          fehler: 'Die Balken stückeln, wo kein Pfosten steht. Ein Stoß gehört immer über einen Pfosten.',
          sicher: 'Zu zweit heben, jeder auf seinem Bock.',
          werkzeug: ['Akkuschrauber', 'Maßband', 'Leiter'],
          material: [`${2 * PF.length} Winkelverbinder`, `${PF.length} Schrauben 8 × 240`],
          leute: 3,
          minuten: 60,
          setzt: ['raehm-l', 'raehm-r'],
        },
        () => {
          bring('raehm-l', 0, LINKS, 1);
          bring('raehm-r', 0, RECHTS, 1);
          g(0, 'schrauben', [hw - 0.05, Y(sV), zR0], RECHTS, { dauer: 5 });
          g(2, 'messen', [0, Y(sV), 1.7], VOR, { mit: 1, dauer: 5 });
        }
      );
      schritt(
        'kopfband',
        'Gerüst',
        'Kopfbänder einsetzen',
        {
          was: `Schräge Hölzer 8 × 8 zwischen Pfosten und Rähm, ${KB.length} Stück im Winkel von 45°. Sie machen aus wackligen Pfosten ein steifes Gerüst. Jetzt dürfen die Stützen weg.`,
          achten: 'Kräftig am Pfosten rütteln: Oben bewegt sich nichts mehr.',
          fehler:
            'Auf die Kopfbänder verzichten, weil sie im Weg sind. Ein offenes Dach ohne Aussteifung legt der erste Sturm um.',
          werkzeug: ['Handsäge', 'Winkel', 'Akkuschrauber'],
          material: [`${2 * KB.length} Holzbauschrauben 8 × 160`],
          minuten: 90,
          setzt: KB,
          nimmt: ['stuetze-v1', 'stuetze-v2'],
        },
        () => {
          KB.forEach((id, i) =>
            g(id.includes('-l') ? 0 : 1, 'setzen', mitte(id), sei(id), { teil: id, dauer: 4, zeit: Math.floor(i / 2) })
          );
          zeit = Math.ceil(KB.length / 2);
          g(0, 'schrauben', [-(hw - 0.05), Y(sV - 0.3), zR0 - 0.25], LINKS, { dauer: 5 });
          g(1, 'schrauben', [hw - 0.05, Y(sV - 0.3), zR0 - 0.25], RECHTS, { dauer: 5 });
        }
      );
      const zf = ob(0) - 0.17;
      for (const [k, s] of [
        ['1', 0.5],
        ['2', D - 0.35],
      ])
        hilf(
          'firststuetze-' + k,
          'Stütze unter dem First',
          'holz',
          [
            box('holz', -0.03, 0.03, Y(s - 0.03), Y(s + 0.03), 0.05, zf, 'z'),
            box('schal', -0.16, 0.16, Y(s - 0.16), Y(s + 0.16), 0.0, 0.05, 'x'),
          ],
          6
        );
      schritt(
        'first',
        'Dachstuhl',
        'Firstbrett und erstes Sparrenpaar',
        {
          was: `Das Firstbrett, 3 × 16 cm und ${m(D + VORN - 0.07)} lang, auf zwei Hilfsstützen genau unter den First des Hauses stellen. Dann vorn das erste Sparrenpaar: oben gegen das Brett, unten mit einer 2 cm tiefen Kerbe auf dem Rähm.`,
          achten: `Die Neigung ist dieselbe wie am Hausdach, ${grad}°. Von der Seite gesehen laufen beide Dächer gleich.`,
          fehler: 'Einen Sparren allein anlehnen. Er drückt das Brett zur Seite, deshalb immer paarweise arbeiten.',
          sicher: 'Die Leiter wird gehalten, solange jemand darauf steht.',
          werkzeug: ['Handsäge', 'Stechbeitel', 'Akkuschrauber', 'Leiter'],
          material: ['Firstbrett', '4 Holzbauschrauben 8 × 200', '2 Latten als Stützen'],
          leute: 4,
          minuten: 75,
          setzt: ['firststuetze-1', 'firststuetze-2', 'firstpfette', `sparren-l${n}`, `sparren-r${n}`],
        },
        () => {
          bring('firststuetze-2', 3, VOR);
          bring('firstpfette', 0, VOR, 1);
          bring(`sparren-l${n}`, 0, LINKS, 2);
          bring(`sparren-r${n}`, 1, RECHTS, 3);
          g(0, 'schrauben', [-(hw - 0.05), Y(sV), ob(hw - 0.05)], LINKS, { dauer: 5 });
          g(1, 'schrauben', [hw - 0.05, Y(sV), ob(hw - 0.05)], RECHTS, { dauer: 5 });
        }
      );
      schritt(
        'sparren2',
        'Dachstuhl',
        'Die übrigen Sparren',
        {
          was: `Noch ${n} Paare im Abstand von ${m(a)}, das letzte dicht am Haus. Es berührt die Wand nicht, denn beide Bauten bewegen sich für sich.`,
          achten: 'Eine Latte quer über alle Sparren gelegt berührt jeden. Wo Luft ist, die Kerbe nacharbeiten.',
          fehler: 'Den Abstand nur unten messen. Er muss oben und unten stimmen.',
          werkzeug: ['Akkuschrauber', 'Abstandslatte', 'Leiter'],
          material: [`${4 * n} Holzbauschrauben 8 × 200`],
          leute: 4,
          minuten: 30 + 30 * n,
          setzt: Array.from({ length: n }, (_, i) => n - 1 - i).flatMap(i => [`sparren-l${i}`, `sparren-r${i}`]),
        },
        () => {
          for (let i = n - 1; i >= 0; i--) {
            bring(`sparren-l${i}`, 0, LINKS, 2);
            bring(`sparren-r${i}`, 1, RECHTS, 3);
          }
          g(0, 'schrauben', [-(hw - 0.05), Y(sP[1]), ob(hw - 0.05)], LINKS, { dauer: 4 });
        }
      );
      schritt(
        'zangen',
        'Dachstuhl',
        'Zangen anschrauben',
        {
          was: `Jedes Sparrenpaar bekommt zwei Bretter 4 × 12 quer, eines hinten, eines vorn, in ${m(zZ)} Höhe. Sie halten die Sparren zusammen, damit das Dach die Wände nicht auseinanderdrückt. Je Seite zwei Bolzen. Danach kommen die Hilfsstützen weg.`,
          achten: 'Alle Zangen liegen auf einer Höhe. Man geht aufrecht darunter durch.',
          fehler: 'Die Hilfsstützen vor den Zangen wegnehmen. Dann spreizt sich das Dach.',
          werkzeug: ['Akkuschrauber', 'Bohrer 12 mm', 'Ringschlüssel', 'Wasserwaage', 'Leiter'],
          material: [`${2 * ZA.length} Bolzen M12 mit Scheiben`],
          leute: 3,
          minuten: 30 * (n + 1),
          setzt: ZA,
          nimmt: ['firststuetze-1', 'firststuetze-2'],
        },
        () => {
          ZA.forEach((id, i) => {
            if (i % 2 === 0) bring(id, 0, VOR, 1);
            else g(0, 'setzen', mitte(id), VOR, { teil: id, mit: 1, dauer: 3, zeit: zeit++ });
          });
          g(0, 'bohren', [-(hw - 0.5), Y(sV + 0.08), zZ + 0.06], VOR, { dauer: 5 });
          g(1, 'schrauben', [hw - 0.5, Y(sV + 0.08), zZ + 0.06], VOR, { dauer: 5 });
        }
      );
    }
    const f = wirt.first,
      grad = Math.round((Math.atan(tan) * 180) / Math.PI),
      kg = id => Math.round(BY.get(id).kg),
      diag = Math.hypot(w, D),
      beton = FU.length * F * F * (TIEF + KOPF),
      rasen = (w + 0.4) * (D + 0.2) * 0.1,
      nP = 2 * (n + 1),
      lfm = S.filter(e => e.mass && e.lager === 'holz').reduce((v, e) => v + e.mass[2] / 100, 0),
      steg = dach === 'steg',
      breit1 = sP[1] - Math.max(0.012, a - 0.98) / 2 - 0.03, // the panel at the house, from the wall to the first joint (gb_wg.js)
      RAUM = bruest === 'zu', // a closed room (gb_wg.js) instead of a winter garden
      OFFEN = bruest === 'offen', // … a porch on posts
      VER = OFFEN && boden === 'dielen', // … with a deck
      fu = (...k) => FU.find(e => k.includes(e[0])) || FU[FU.length - 1]; // a footing to work at, the first of these there is
    schritt(
      'klaeren',
      'Vorbereiten',
      'Erst klären, dann bauen',
      {
        was: `Das Grundstück liegt im Außenbereich. Fragt deshalb zuerst beim Bauamt nach, am besten mit einem Bild aus diesem Plan. Messt dann am Haus nach, was hier nur angenommen ist: Unterkante des Ortgangbretts unter dem First ${m(f.z)}, Dachüberstand ${m(wirt.vor)}${hausT ? `, Hintertür ${de(hausT.b - hausT.a)} × ${m(hausT.h - 0.12)}` : ''}.`,
        achten: `Drei Maße entscheiden, ob alles passt: die Höhe unter dem Ortgangbrett, die Dachneigung (hier ${grad}°) und die Lage der Tür.`,
        fehler: 'Nach Augenmaß loslegen. Fehlen am Giebel zehn Zentimeter, stößt das neue Dach ans alte.',
        werkzeug: ['Maßband', 'Wasserwaage mit Winkelanzeige', 'Leiter'],
        material: ['Bleistift und Skizze'],
        leute: 3,
        minuten: 90,
      },
      () => {
        g(0, 'messen', [0, Y(0.05), 1.7], VOR, { mit: 1, dauer: 6 });
        g(2, 'schauen', [0, Y(0.3), 1.6], VOR, { dauer: 6 });
        dann();
        g(1, 'wasserwaage', [xH + 0.2, Y(0.05), 1.2], VOR, { dauer: 5 });
        g(0, 'messen', [0, Y(0.05), 2.0], VOR, { dauer: 5 });
      }
    );
    schritt(
      'holz',
      'Vorbereiten',
      'Holz aussuchen und zuschneiden',
      {
        was: `Von der eigenen Säge nur trockene, gerade Balken ohne große Äste nehmen: unter 20 % Holzfeuchte und von jemandem sortiert, der es gelernt hat. Alles auf Länge schneiden, zusammen rund ${de(lfm, 0)} m: ${nP} Sparren zu ${m(lSp + 0.05)}, ${OFFEN ? 'das Firstbrett' : 'die Firstpfette'} ${m(D + VORN - 0.07)}, zwei Rähme zu ${m(D + VORN - 0.1)}, dazu ${OFFEN ? 'Pfosten, Zangen und Kopfbänder' : 'Schwellen, Pfosten und Riegel'}.`,
        achten:
          'Den ersten Sparren als Schablone nehmen und alle anderen danach anzeichnen. Nur so werden sie wirklich gleich.',
        fehler: OFFEN
          ? 'Nasses Holz verbauen. Es schwindet und verdreht sich, und die Schrauben werden locker.'
          : 'Nasses Holz verbauen. Es schwindet und verdreht sich, und im Sommer klemmen die Fenster.',
        sicher: 'Schutzbrille und Handschuhe. Das Holz liegt fest auf zwei Böcken, niemand hält es frei in der Hand.',
        werkzeug: ['Handsäge oder Akku-Kreissäge', 'Winkel', 'Maßband', 'zwei Böcke'],
        material: [`rund ${de(lfm, 0)} m Balken`],
        leute: 3,
        minuten: 240,
        setzt: ['bock-1', 'bock-2', 'werkholz'],
      },
      () => {
        bring('werkholz', 1, VOR, 3);
        g(2, 'messen', [-0.3, vy, 0.92], [0, -1], { dauer: 4 });
        dann();
        g(0, 'saegen', [0.98, vy, 0.88], VOR, { dauer: 8 });
        g(1, 'halten', [-0.9, vy, 0.9], [0, -1], { dauer: 8 });
      }
    );
    schritt(
      'platz',
      'Vorbereiten',
      'Platz räumen, Rasen abheben',
      {
        was: `Die Trittstufe an der Hintertür wegnehmen. Auf ${de(w + 0.4)} × ${m(D + 0.2)} den Rasen mit den Wurzeln etwa 10 cm tief abstechen: rund ${de(rasen, 1)} m³, also etwa ${Math.round(rasen / 0.07)} Schubkarren.`,
        achten: 'Der Boden darunter ist fest und eben. Weiche Stellen ausheben und mit Schotter füllen.',
        fehler: 'Die Grassoden wegwerfen. Umgedreht aufgestapelt werden sie in einem Jahr gute Erde.',
        werkzeug: ['Spaten', 'Schaufel', 'Schubkarre'],
        leute: 3,
        minuten: 180,
        setzt: ['planum'],
        nimmt: ['werkholz'],
      },
      () => {
        g(0, 'graben', [-0.9, Y(1.2), 0], VOR, { dauer: 7 });
        g(1, 'graben', [0.9, Y(1.4), 0], VOR, { dauer: 7 });
        g(3, 'schaufeln', [0.1, Y(D - 0.4), 0], VOR, { dauer: 7 });
      }
    );
    schritt(
      'schnur',
      'Vorbereiten',
      'Schnurgerüst spannen',
      {
        was: `An jeder Ecke einen Winkelbock aus drei Pflöcken und zwei Brettern setzen, etwas außerhalb, damit er beim Graben stehen bleibt. Die Schnüre rahmen genau ${de(w)} × ${m(D)} ein. Die Mitte liegt unter dem First des Hauses: Ein Lot vom First herunter zeigt sie an.`,
        achten: `Beide Diagonalen sind gleich lang, hier ${m(diag)}. Dann ist das Rechteck wirklich rechtwinklig.`,
        fehler: 'Sich nach der alten Hauswand richten. Sie ist selten gerade. Es gelten die Schnur und der First.',
        werkzeug: ['Hammer', 'Maßband', 'Lot', 'Wasserwaage'],
        material: ['12 Pflöcke', '8 Brettstücke', '20 m Maurerschnur'],
        leute: 3,
        minuten: 60,
        setzt: ['ecke-1', 'ecke-2', 'ecke-3', 'ecke-4', 'schnur-1', 'schnur-2', 'schnur-3', 'schnur-4'],
      },
      () => {
        g(1, 'haemmern', [-hw - 0.42, Y(D) + 0.42, 0.42], VOR, { dauer: 5, teil: 'ecke-3' });
        g(0, 'haemmern', [hw + 0.42, Y(D) + 0.42, 0.42], VOR, { dauer: 5, teil: 'ecke-4' });
        dann();
        g(0, 'messen', [hw, Y(D), 0.4], VOR, { mit: 2, dauer: 6 });
        g(1, 'wasserwaage', [-hw - 0.2, Y(D) + 0.44, 0.38], VOR, { dauer: 6 });
      }
    );
    schritt(
      'graben',
      'Fundament',
      `${FU.length} Löcher graben`,
      {
        was: `Jedes Loch ${de(F * 100, 0)} × ${cm(F)} breit und ${cm(TIEF)} tief, bis in den gewachsenen Boden. So tief friert es hier nicht. Direkt am Haus immer nur ein Loch offen haben und es gleich betonieren.`,
        achten: 'Die Löcher sind unten so breit wie oben, die Sohle ist fest und ohne lose Erde.',
        fehler: 'Am Haus alle Löcher zugleich öffnen. Dann kann der Boden unter der Hausplatte nachgeben.',
        sicher: 'Vorher klären, ob hier Leitungen liegen. Offene Löcher abdecken, wenn ihr geht.',
        werkzeug: ['Spaten', 'Handbagger oder Erdbohrer', 'Schubkarre'],
        leute: 3,
        minuten: 420,
        setzt: [...ids(/^$/), 'haufen-1', 'haufen-2', ...FU.map(e => 'loch-' + e[0])],
      },
      () => {
        const [k1, x1, s1] = fu('l3', 'l2'),
          [k2, x2, s2] = fu('v2', 'r3', 'r2'),
          [k3, x3, s3] = OFFEN ? fu('r1') : fu('r2');
        g(0, 'graben', [x2, Y(s2), 0], VOR, { dauer: 8, teil: 'loch-' + k2 });
        g(1, 'graben', [x1, Y(s1), 0], LINKS, { dauer: 8, teil: 'loch-' + k1 });
        g(3, 'schaufeln', [x3, Y(s3), 0], RECHTS, { dauer: 8, teil: 'loch-' + k3 });
      }
    );
    schritt(
      'schalen',
      'Fundament',
      'Köpfe einschalen',
      {
        was: OFFEN
          ? `In jedes Loch 10 cm Schotter geben und feststampfen. Oben einen niedrigen Rahmen aus Brettern setzen: Der Beton endet knapp über dem Boden, ${VER ? 'später laufen die Dielen darüber' : 'und ein Stahlschuh hebt den Pfosten aus dem Spritzwasser'}. Zum Haus hin kommt ein weicher Streifen, denn Alt und Neu setzen sich verschieden.`
          : `In jedes Loch 10 cm Schotter geben und feststampfen. Oben Rahmen aus Brettern setzen: Unter den Schwellen endet der Beton ${cm(KOPF)} über dem Gelände, so steht das Holz im Trockenen. Neben der Hintertür endet er tiefer, dort laufen später die Platten darüber. Zum Haus hin kommt ein weicher Streifen, denn Alt und Neu setzen sich verschieden.`,
        achten:
          'Alle Oberkanten liegen auf einer Höhe. Mit der Schnur und der Wasserwaage von Rahmen zu Rahmen prüfen.',
        fehler: 'Jeden Rahmen für sich nach dem Boden ausrichten. Am Ende steht das ganze Gerüst schief.',
        werkzeug: ['Handstampfer', 'Hammer', 'Wasserwaage'],
        material: [
          'Schalbretter',
          'Trennstreifen aus Schaum, 2 cm',
          `rund ${de(FU.length * F * F * 0.1 * 1.8, 1)} t Schotter`,
        ],
        leute: 3,
        minuten: 150,
        setzt: ['trenn', ...FU.map(e => 'schal-' + e[0])],
      },
      () => {
        const [, x1, s1] = fu('v2', 'r2'),
          [k2, x2, s2] = fu('l3', 'l2'),
          [, x3, s3] = fu('r3', 'r1');
        g(3, 'stampfen', [x1, Y(s1), 0], VOR, { dauer: 6 });
        g(1, 'haemmern', [x2 - F / 2, Y(s2), 0.15], LINKS, { dauer: 6, teil: 'schal-' + k2 });
        g(2, 'wasserwaage', [x3, Y(s3 + F / 2), 0.17], VOR, { dauer: 6 });
      }
    );
    schritt(
      'beton',
      'Fundament',
      'Beton mischen und einfüllen',
      {
        was: `Rund ${de(beton, 1)} m³ Beton, von Hand in kleinen Portionen: ein Teil Zement, vier Teile Kies, Wasser aus dem Brunnen nur so viel, dass die Mischung erdfeucht bleibt. Einfüllen, mit einer Latte stochern, oben glatt abziehen. ${OFFEN ? 'In jeden Kopf gleich den Pfostenschuh setzen, nach der Schnur ausgerichtet.' : 'In die zwei Köpfe neben der Hintertür gleich die Pfostenschuhe setzen.'}`,
        achten:
          'Wenn Luftblasen aufhören und die Oberfläche geschlossen ist, ist der Beton dicht. Danach zwei Tage warten, bevor Last darauf kommt.',
        fehler: 'Zu viel Wasser. Der Beton läuft dann schön, wird aber nie richtig fest.',
        sicher: 'Frischer Beton ätzt. Handschuhe und Brille tragen, Spritzer sofort abwaschen.',
        werkzeug: ['Mischkübel', 'Schaufel', 'Eimer', 'Latte', 'Kelle'],
        material: [
          `${Math.ceil((beton * 320) / 25)} Sack Zement`,
          `${de(beton * 1.85, 1)} t Kies 0–16`,
          `${OFFEN ? FU.length : 2} Pfostenschuhe`,
        ],
        leute: 4,
        minuten: 360,
        warten: 48,
        setzt: FU.map(e => 'fund-' + e[0]),
      },
      () => {
        const [k1, x1, s1] = fu('v1', 'l1'),
          [, x2, s2] = fu('l3', 'l2'),
          [, x3, s3] = fu('r3', 'r2');
        g(3, 'mischen', [hw + 1.0, Y(D) + 1.5, 0.3], VOR, { dauer: 8 });
        g(0, 'giessen', [x1, Y(s1), 0.15], VOR, { dauer: 8, teil: 'fund-' + k1 });
        g(1, 'stampfen', [x2, Y(s2), 0.1], LINKS, { dauer: 8 });
        g(2, 'abziehen', [x3, Y(s3), 0.15], RECHTS, { dauer: 8 });
      }
    );
    const RD = ids(/^rand-/);
    schritt(
      'ausschalen',
      'Fundament',
      RD.length ? 'Ausschalen und Randsteine setzen' : 'Ausschalen und verfüllen',
      {
        was: OFFEN
          ? `Bretter und Schnüre abnehmen, die Löcher rundum verfüllen und feststampfen.${VER ? ` Außen herum kommen ${RD.length} Randsteine in etwas Beton. Sie halten das Schotterbett, und die Dielen laufen später bündig darüber.` : ''}`
          : `Bretter und Schnüre abnehmen, die Löcher rundum verfüllen. Zwischen die Köpfe kommen ${RD.length} Randsteine in etwas Beton, bündig unter der späteren Schwelle. Sie halten das Schotterbett zusammen und lassen Mäuse und Wind draußen.`,
        achten: OFFEN
          ? 'Alle Pfostenschuhe stehen in einer Flucht und gleich hoch.'
          : 'Eine Latte von Kopf zu Kopf berührt jeden Stein. Unter der Tür liegen sie tiefer, dort kommt die Türschwelle hin.',
        fehler: RD.length
          ? 'Die Steine lose hinstellen. Sobald der Schotter gestampft wird, kippen sie nach außen.'
          : 'Zu früh ausschalen. Zwei Tage sollte der Beton stehen, sonst brechen die Kanten.',
        werkzeug: ['Hammer', 'Schaufel', 'Gummihammer', 'Wasserwaage'],
        material: RD.length ? [`${RD.length} Randsteine 25 × 5 cm`, '2 Sack Zement'] : [],
        leute: 4,
        minuten: 180,
        setzt: RD,
        nimmt: [
          ...FU.flatMap(e => ['schal-' + e[0], 'loch-' + e[0]]),
          'haufen-1',
          'haufen-2',
          'ecke-1',
          'ecke-2',
          'ecke-3',
          'ecke-4',
          'schnur-1',
          'schnur-2',
          'schnur-3',
          'schnur-4',
        ],
      },
      () => {
        const [, x1, s1] = fu('v1', 'l2');
        g(1, 'haemmern', [x1, Y(s1 + 0.15), 0.12], VOR, { dauer: 4 });
        g(3, 'schaufeln', [-hw - 0.2, Y(D * 0.7), 0.05], LINKS, { dauer: 5 });
        dann();
        RD.forEach((id, i) =>
          g(
            i % 2 ? 1 : 0,
            'legen',
            mitte(id),
            id.startsWith('rand-l') ? LINKS : id.startsWith('rand-r') ? RECHTS : VOR,
            { teil: id, dauer: 3, zeit: zeit + Math.floor(i / 2) }
          )
        );
        if (!RD.length) {
          g(0, 'stampfen', [x1, Y(s1 + 0.2), 0.02], VOR, { dauer: 5 });
          return;
        }
        zeit += Math.ceil(RD.length / 2);
        g(0, 'klopfen', mitte(RD[0]), LINKS, { dauer: 4 });
        g(2, 'wasserwaage', mitte(RD[RD.length - 1]), VOR, { dauer: 4 });
      }
    );
    if (BY.has('schotter'))
      schritt(
        'schotter',
        'Fundament',
        'Schotter verdichten',
        {
          was: 'Zwischen den Randsteinen 15 cm Schotter einbringen, in zwei Lagen feststampfen und eben abziehen. Er hält den Boden trocken und trägt später den Belag.',
          achten: 'Beim Darübergehen bewegt sich nichts mehr.',
          fehler: 'Alles auf einmal hineinkippen. Dann bleibt die untere Hälfte locker, und der Boden senkt sich.',
          werkzeug: ['Schubkarre', 'Schaufel', 'Handstampfer', 'Abziehlatte'],
          material: [`rund ${de((w - 0.2) * D * 0.15 * 1.7, 1)} t Schotter 0–32`],
          leute: 4,
          minuten: 180,
          setzt: ['schotter'],
        },
        () => {
          g(3, 'schaufeln', [0.6, Y(D - 0.6), 0.05], VOR, { dauer: 7 });
          g(1, 'schaufeln', [-0.7, Y(D - 0.7), 0.05], VOR, { dauer: 7 });
          dann();
          g(0, 'stampfen', [-0.6, Y(1.4), 0.05], VOR, { dauer: 7 });
          g(2, 'abziehen', [0.5, Y(1.6), 0.05], VOR, { dauer: 7 });
        }
      );
    if (OFFEN) vorbau();
    else {
      schritt(
        'schwellen',
        'Gerüst',
        'Schwellen legen',
        {
          was: `Auf Betonköpfe und Randsteine einen durchgehenden Streifen Dachpappe legen, darauf die Schwellen: links und rechts je ${m(D - 0.07)} lang, vorn zwei kurze bis zur Tür. Mit Winkeln im Beton verdübeln.`,
          achten: 'Überall waagerecht, und die beiden Diagonalen stimmen wieder überein.',
          fehler: 'Holz direkt auf den Beton legen. Es saugt Feuchte und fault von unten.',
          werkzeug: ['Akkubohrer mit Steinbohrer', 'Akkuschrauber', 'Wasserwaage'],
          material: ['Dachpappe', `${FU.length - 2} Winkel mit Dübeln`],
          leute: 3,
          minuten: 90,
          setzt: ['pappe', 'schwelle-l', 'schwelle-r', 'schwelle-vl', 'schwelle-vr'],
        },
        () => {
          g(2, 'legen', [hw - 0.05, Y(D / 2), KOPF], RECHTS, { teil: 'pappe', dauer: 4 });
          dann();
          bring('schwelle-l', 0, LINKS, 1);
          bring('schwelle-r', 0, RECHTS, 1);
          bring('schwelle-vl', 2, VOR);
          bring('schwelle-vr', 2, VOR);
          g(0, 'bohren', [-(hw - 0.05), Y(D - 0.2), 0.25], LINKS, { dauer: 5 });
          g(1, 'schrauben', [hw - 0.05, Y(D - 0.2), 0.25], RECHTS, { dauer: 5 });
          g(2, 'wasserwaage', [xT + 0.3, Y(sV), 0.27], VOR, { dauer: 5 });
        }
      );
      schritt(
        'hausrahmen',
        'Gerüst',
        'Rahmen am Haus aufstellen',
        {
          was: `Zwei Türpfosten, Sturzriegel und Firststiel auf den Böcken zusammenschrauben, zu zweit aufrichten und in die Pfostenschuhe stellen, dazu die beiden Eckpfosten. Der Rahmen trägt sich selbst. An der Bretterwand halten ihn nur sechs Schlüsselschrauben in den Ständern des Hauses, in senkrechten Langlöchern.`,
          achten: 'Der Firststiel steht genau unter dem First des Hauses und in beide Richtungen im Lot.',
          fehler: 'Fest mit dem Haus verschrauben. Alt und Neu setzen sich verschieden, und dann reißt es.',
          sicher: 'Schräge Stützen halten den Rahmen. Erst loslassen, wenn beide fest sind.',
          werkzeug: ['Akkuschrauber', 'Bohrer 12 mm', 'Ringschlüssel', 'Wasserwaage'],
          material: ['6 Schlüsselschrauben 10 × 120', '8 Winkelverbinder', '2 Latten als Stützen'],
          leute: 4,
          minuten: 120,
          setzt: [
            'stiel-hl',
            'stiel-hr',
            'stuetze-h1',
            'stuetze-h2',
            'sturz-h',
            'firststiel-h',
            'pfosten-l0',
            'pfosten-r0',
            'schlossschrauben',
          ],
        },
        () => {
          bring('stiel-hl', 0, VOR, 1);
          bring('stiel-hr', 0, VOR, 1);
          g(3, 'halten', [-xH, Y(sW), 1.3], VOR, { dauer: 6 });
          g(1, 'schrauben', [xH, Y(sW + 0.05), 1.65], VOR, { dauer: 6, teil: 'stuetze-h2' });
          g(2, 'wasserwaage', [xH + 0.05, Y(sW), 1.1], RECHTS, { dauer: 6 });
          dann();
          bring('sturz-h', 0, VOR, 1);
          bring('firststiel-h', 0, VOR);
          bring('pfosten-l0', 2, LINKS);
          bring('pfosten-r0', 2, RECHTS);
          g(0, 'bohren', [xH, Y(sW + 0.05), 1.75], VOR, { dauer: 5 });
          dann();
          g(1, 'schrauben', [-xH, Y(sW + 0.05), 1.75], VOR, { dauer: 5, teil: 'schlossschrauben' });
        }
      );
      schritt(
        'frontrahmen',
        'Gerüst',
        'Vorderen Rahmen aufstellen',
        {
          was: `Genauso den Rahmen mit der ${m(bT)} breiten Türöffnung: Türpfosten, Sturzriegel, Firststiel, die Eckpfosten und zwei kurze Riegel in ${m(zR0 + 0.06)} Höhe.`,
          achten: `Zwischen dem hinteren und dem vorderen Firststiel sind es oben und unten gleich viel, hier ${m(sV - sW)}.`,
          fehler: 'Die Stützen zu früh wegnehmen. Erst Dach und Brüstung machen das Gerüst steif.',
          sicher: 'Zwei Personen richten auf, eine schraubt die Stütze an, niemand steht in Fallrichtung.',
          werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Schraubzwingen'],
          material: ['14 Winkelverbinder', '2 Latten als Stützen'],
          leute: 4,
          minuten: 120,
          setzt: [
            'stiel-vl',
            'stiel-vr',
            'stuetze-v1',
            'stuetze-v2',
            'sturz-v',
            'firststiel-v',
            `pfosten-l${n}`,
            `pfosten-r${n}`,
            'riegel-vl',
            'riegel-vr',
          ],
        },
        () => {
          bring('stiel-vl', 0, VOR, 1);
          bring('stiel-vr', 0, VOR, 1);
          g(3, 'halten', [-xT, Y(sV), 1.3], VOR, { dauer: 6 });
          g(1, 'schrauben', [xT, Y(sV + 0.05), 1.65], VOR, { dauer: 6, teil: 'stuetze-v2' });
          g(2, 'wasserwaage', [xT + 0.05, Y(sV), 1.1], RECHTS, { dauer: 6 });
          dann();
          bring('sturz-v', 0, VOR, 1);
          bring('firststiel-v', 0, VOR);
          bring(`pfosten-l${n}`, 2, LINKS);
          bring(`pfosten-r${n}`, 2, RECHTS);
          bring('riegel-vl', 1, VOR);
          bring('riegel-vr', 1, VOR);
          g(0, 'schrauben', [xT + 0.05, Y(sV), zR0 + 0.06], VOR, { dauer: 5 });
        }
      );
      schritt(
        'raehme',
        'Gerüst',
        'Seitenpfosten und Rähme',
        {
          was: `Die übrigen Pfosten im Abstand von ${m(a)} auf die Schwellen stellen. Darauf links und rechts das Rähm legen, je ${m(D + VORN - 0.1)} lang, und auf jedem Pfosten mit zwei Winkeln verschrauben.`,
          achten:
            'Eine Schnur von Ende zu Ende zeigt jede Welle. Die Abstände der Pfosten sind später die Breite der Fensterfelder.',
          fehler: 'Die Felder nach Gefühl teilen. Erst die alten Fensterflügel messen, dann die Pfosten setzen.',
          werkzeug: ['Akkuschrauber', 'Maßband', 'Schnur', 'Leiter'],
          material: [`${4 * (n + 1)} Winkelverbinder`],
          leute: 3,
          minuten: 90,
          setzt: [
            ...ids(/^pfosten-[lr]\d$/).filter(id => !id.endsWith('0') && !id.endsWith(String(n))),
            'raehm-l',
            'raehm-r',
          ],
        },
        () => {
          for (const id of ids(/^pfosten-[lr]\d$/).filter(e => !e.endsWith('0') && !e.endsWith(String(n))))
            bring(id, 0, id[8] === 'l' ? LINKS : RECHTS);
          bring('raehm-l', 0, LINKS, 1);
          bring('raehm-r', 0, RECHTS, 1);
          g(0, 'schrauben', [hw - 0.05, Y(sP[1]), zR0], RECHTS, { dauer: 5 });
          g(1, 'schrauben', [-(hw - 0.05), Y(sP[1]), zR0], LINKS, { dauer: 5 });
          g(2, 'schauen', [0, Y(D), 1.8], VOR, { dauer: 5 });
        }
      );
      if (ids(/^brust-/).length) {
        schritt(
          'brust',
          'Gerüst',
          RAUM ? 'Fensterriegel einsetzen' : 'Brüstungsriegel einsetzen',
          {
            was: RAUM
              ? `Wo ein Fenster hinkommt, sitzt unten und oben ein Riegel zwischen den Pfosten, hier in 0,89 m und ${m(BY.get(ids(/^kopf-/)[0]).p[0].a[4])} Höhe. Sie tragen das Fenster und halten die Platten.`
              : `Zwischen die Pfosten kommt in ${m(zB0)} Höhe ein Riegel. Auf ihm stehen später die Fenster, darunter wird die Brüstung geschlossen.`,
            achten: 'Alle Riegel liegen auf einer Höhe. Ein Klotz mit dem richtigen Maß als Lehre spart das Messen.',
            fehler: 'Schräg durch das Hirnholz schrauben, ohne vorzubohren. Es reißt.',
            werkzeug: ['Akkuschrauber', 'Bohrer 4 mm', 'Wasserwaage'],
            material: [`${4 * ids(/^(brust|kopf)-/).length} Schrauben 6 × 140`],
            minuten: 60,
            setzt: ids(/^(brust|kopf)-/),
          },
          () => {
            const L1 = ids(/^(brust|kopf)-/);
            bring(L1[0], 0, L1[0].includes('-l') ? LINKS : L1[0].includes('-r') ? RECHTS : VOR);
            for (const id of L1.slice(1))
              g(
                id.includes('-r') ? 1 : 0,
                'setzen',
                mitte(id),
                id.includes('-v') ? VOR : id.includes('-r') ? RECHTS : LINKS,
                { teil: id, dauer: 3, zeit: zeit++ }
              );
            g(0, 'schrauben', [-(hw - 0.05), Y(sP[1] + 0.05), zB0 + 0.03], LINKS, { dauer: 5 });
            g(1, 'schrauben', [hw - 0.05, Y(sP[1] + 0.05), zB0 + 0.03], RECHTS, { dauer: 5 });
          }
        );
      }
      const steif = bruest === 'ohne' ? ids(/^kreuz-/) : ids(/^steif-/);
      schritt(
        'steif',
        'Gerüst',
        'Aussteifen und Stützen wegnehmen',
        {
          was: RAUM
            ? 'Innen gegen jedes Feld eine 15 mm starke Platte schrauben, von der Schwelle bis zum Rähm, rundum alle 15 cm eine Schraube. Sie halten das Gerüst im Winkel und sind später gleich die Innenwand. Jetzt dürfen die schrägen Stützen weg.'
            : bruest === 'holz'
              ? 'Innen gegen jedes Brüstungsfeld eine 15 mm starke Platte schrauben, rundum alle 15 cm eine Schraube. Die Platten halten das Gerüst im Winkel wie der Boden einer Schublade. Jetzt dürfen die schrägen Stützen weg.'
              : 'In die Eckfelder kommen gekreuzte Stahlbänder mit Spannschloss. Sie halten das Gerüst im Winkel. Jetzt dürfen die schrägen Stützen weg.',
          achten: 'Kräftig am Eckpfosten rütteln: Unten gibt nichts nach.',
          fehler:
            'Auf die Aussteifung verzichten, weil es ja schon steht. Ohne sie schiebt der erste Sturm das Haus schief.',
          werkzeug: ['Akkuschrauber', 'Zollstock'],
          material:
            bruest !== 'ohne'
              ? [`${felder.length} Dreischichtplatten 15 mm`, 'rund 200 Schrauben 4 × 40']
              : ['4 Stahlband-Kreuze mit Spannschloss'],
          minuten: 90,
          setzt: steif,
          nimmt: ['stuetze-h1', 'stuetze-h2', 'stuetze-v1', 'stuetze-v2'],
        },
        () => {
          bring(steif[0], 0, RECHTS);
          steif.slice(1).forEach((id, i) =>
            g(i % 2, 'setzen', mitte(id), id.includes('-v') ? [0, -1] : id.includes('-r') ? LINKS : RECHTS, {
              teil: id,
              dauer: 3,
              zeit: zeit++,
            })
          );
          g(0, 'schrauben', [-(hw - 0.09), Y(sP[1] + 0.1), 0.6], RECHTS, { dauer: 5 });
          g(1, 'schrauben', [hw - 0.09, Y(sP[1] + 0.1), 0.6], LINKS, { dauer: 5 });
        }
      );
      // ---- the roof
      schritt(
        'first',
        'Dachstuhl',
        'Firstpfette auflegen',
        {
          was: `Zu zweit, jeder auf einem Bock: die Firstpfette, ${m(D + VORN - 0.07)} lang und etwa ${kg('firstpfette')} kg schwer, auf die beiden Firststiele heben und mit Winkeln sichern. Sie trägt die Hälfte des Dachs.`,
          achten:
            'Sie ist waagerecht und läuft genau auf den First des Hauses zu. Das fertige Dach bleibt überall 8 cm unter dem Ortgangbrett.',
          fehler: 'Die Pfette am Haus auflegen oder anhängen. Die alte Wand ist dafür nicht gebaut.',
          sicher: 'Einer sagt an, beide heben gleichzeitig. Auf Böcken stehen, nicht auf der letzten Leitersprosse.',
          werkzeug: ['zwei Böcke', 'Akkuschrauber', 'Wasserwaage'],
          material: ['4 Winkelverbinder'],
          leute: 3,
          minuten: 45,
          setzt: ['firstpfette'],
        },
        () => {
          bring('firstpfette', 0, VOR, 1);
          g(0, 'schrauben', [0.05, Y(sV), zP0 - 0.05], VOR, { dauer: 6 });
          g(2, 'wasserwaage', [0, Y(D / 2), zP0], RECHTS, { dauer: 6 });
        }
      );
      schritt(
        'sparren1',
        'Dachstuhl',
        'Das erste Sparrenpaar',
        {
          was: `Jeder Sparren bekommt an der Firstpfette und am Rähm eine 2 cm tiefe Kerbe, damit er satt aufliegt. Das erste Paar kommt nach vorn: oben stoßen die Sparren gegeneinander, unten stehen sie 18 cm über. Je Auflager eine lange Schraube schräg durch den Sparren.`,
          achten: `Die Neigung ist dieselbe wie am Hausdach, ${grad}°. Von der Seite gesehen laufen beide Dächer gleich.`,
          fehler: 'Zu tief kerben. Mehr als 3 cm schwächen einen Sparren von 12 cm.',
          sicher: 'Die Leiter wird gehalten, solange jemand darauf steht.',
          werkzeug: ['Handsäge', 'Stechbeitel', 'Akkuschrauber', 'Leiter'],
          material: ['4 Holzbauschrauben 8 × 200'],
          leute: 3,
          minuten: 60,
          setzt: [`sparren-l${n}`, `sparren-r${n}`],
        },
        () => {
          bring(`sparren-l${n}`, 0, LINKS, 2);
          bring(`sparren-r${n}`, 1, RECHTS, 3);
          g(0, 'schrauben', [-(hw - 0.05), Y(sV), ob(hw - 0.05)], LINKS, { dauer: 5 });
          g(1, 'schrauben', [hw - 0.05, Y(sV), ob(hw - 0.05)], RECHTS, { dauer: 5 });
        }
      );
      schritt(
        'sparren2',
        'Dachstuhl',
        'Die übrigen Sparren',
        {
          was: `Noch ${n} Paare im Abstand von ${m(a)}. ${steg ? 'Der Abstand kommt von den Stegplatten: Sie sind 98 cm breit, und jede Fuge liegt mitten auf einem Sparren.' : 'Der Abstand kommt vom Glas: Eine Scheibe, die nur links und rechts aufliegt, darf höchstens 1,20 m überspannen.'}`,
          achten: 'Eine Latte quer über alle Sparren gelegt berührt jeden. Wo Luft ist, die Kerbe nacharbeiten.',
          fehler: 'Den Abstand nur unten messen. Er muss oben und unten stimmen, sonst passt keine Platte.',
          werkzeug: ['Akkuschrauber', 'Abstandslatte', 'Leiter'],
          material: [`${4 * n} Holzbauschrauben 8 × 200`],
          leute: 4,
          minuten: 120,
          setzt: Array.from({ length: n }, (_, i) => n - 1 - i).flatMap(i => [`sparren-l${i}`, `sparren-r${i}`]),
        },
        () => {
          for (let i = n - 1; i >= 0; i--) {
            bring(`sparren-l${i}`, 0, LINKS, 2);
            bring(`sparren-r${i}`, 1, RECHTS, 3);
          }
          g(0, 'schrauben', [-(hw - 0.05), Y(sP[1]), ob(hw - 0.05)], LINKS, { dauer: 4 });
          g(1, 'schrauben', [hw - 0.05, Y(sP[1]), ob(hw - 0.05)], RECHTS, { dauer: 4 });
        }
      );
    }
    schritt(
      'rispen',
      'Dachstuhl',
      'Windrispenbänder spannen',
      {
        was: 'Unter die Sparren kommt auf jeder Dachseite schräg ein gelochtes Stahlband, links nach vorn steigend, rechts nach hinten. An jedem Sparren mit zwei Nägeln fest, am Ende gespannt. Leichte Dachplatten halten das Dach nicht im Winkel, die Bänder tun es.',
        achten: 'Das Band klingt beim Zupfen wie eine tiefe Saite.',
        fehler: 'Nur an den Enden befestigen. Dann schlägt es bei Wind.',
        werkzeug: ['Hammer', 'Bandspanner', 'Leiter'],
        material: ['2 Windrispenbänder 40 × 2', 'Ankernägel 4 × 40'],
        minuten: 45,
        setzt: ['rispe-l', 'rispe-r'],
      },
      () => {
        bring('rispe-l', 0, RECHTS);
        bring('rispe-r', 1, LINKS);
        g(0, 'haemmern', [-(hw - 0.2), Y(sP[0] + 0.05), u(hw - 0.2)], RECHTS, { dauer: 5 });
        g(1, 'haemmern', [hw - 0.2, Y(sP[n] - 0.05), u(hw - 0.2)], LINKS, { dauer: 5 });
      }
    );
    if (BY.has('rinne-l'))
      schritt(
        'rinnen',
        'Dach',
        'Rinnen einhängen',
        {
          was: 'Vor den Platten, denn danach kommt man schlecht heran: Rinnenhalter seitlich an die Sparrenköpfe schrauben und die Rinnen einhängen, mit 1 cm Gefälle nach vorn. Das Regenwasser ist hier euer Wasseranschluss.',
          achten: 'Einen Becher Wasser am Haus hineingießen. Er läuft von allein nach vorn.',
          fehler: 'Die Rinne genau waagerecht hängen. Dann steht das Wasser und im Winter das Eis.',
          werkzeug: ['Akkuschrauber', 'Schnur', 'Leiter'],
          material: [`${2 * (n + 1)} Rinnenhalter`, `2 Rinnen zu ${m(D + VORN)}`],
          minuten: 60,
          setzt: ['rinne-l', 'rinne-r'],
        },
        () => {
          bring('rinne-l', 0, LINKS);
          bring('rinne-r', 1, RECHTS);
          g(0, 'schrauben', [-xE, Y(sV), u(xE) + 0.05], LINKS, { dauer: 5 });
          g(1, 'schrauben', [xE, Y(sV), u(xE) + 0.05], RECHTS, { dauer: 5 });
        }
      );
    if (dach === 'dicht') {
      const SL = ids(/^schalung-l/),
        SR = ids(/^schalung-r/),
        DE = ids(/^deckung-/),
        blech = BY.get(DE[0]).lager === 'blech';
      schritt(
        'schalung1',
        'Dach',
        'Dach verschalen: die erste Seite',
        {
          was: `Von der Traufe nach oben Brett an Brett quer auf die Sparren nageln, ${SL.length} Stück zu ${m(D + VORN - 0.05)}. Das erste Brett steht 3 cm über die Sparrenköpfe hinaus, damit das Wasser in die Rinne tropft.`,
          achten: 'Die Stöße liegen immer mitten auf einem Sparren, und kein Brett federt beim Drücken.',
          fehler: 'Frische, nasse Bretter nehmen. Sie schrumpfen, und die Deckung darüber reißt auf.',
          sicher: 'Von der Leiter oder einem Bock arbeiten, nicht auf losen Brettern stehen.',
          werkzeug: ['Hammer', 'Handsäge', 'Leiter'],
          material: [`${SL.length} Bretter 22 mm`, 'Nägel 3,1 × 65'],
          leute: 3,
          minuten: 90,
          setzt: SL,
        },
        () => {
          bring(SL[0], 0, LINKS, 2);
          SL.slice(1).forEach((id, i) =>
            g(i % 2 ? 2 : 0, 'setzen', mitte(id), LINKS, { teil: id, dauer: 2, zeit: zeit + i })
          );
          zeit += SL.length;
          g(0, 'haemmern', [-xE + 0.3, Y(sP[1]), ob(xE - 0.3) + 0.03], LINKS, { dauer: 5 });
        }
      );
      schritt(
        'schalung2',
        'Dach',
        'Die zweite Dachseite',
        {
          was: `Genauso die rechte Seite, noch einmal ${SR.length} Bretter. Am First stoßen beide Seiten bis auf wenige Millimeter aneinander.`,
          achten: 'Die Traufe bildet auf ganzer Länge eine gerade Linie, mit der Schnur geprüft.',
          fehler: 'Die Reststücke am Rand verbauen. Dort greift der Wind zuerst an.',
          werkzeug: ['Hammer', 'Handsäge', 'Schnur', 'Leiter'],
          material: [`${SR.length} Bretter 22 mm`, 'Nägel 3,1 × 65'],
          leute: 3,
          minuten: 80,
          setzt: SR,
        },
        () => {
          bring(SR[0], 1, RECHTS, 3);
          SR.slice(1).forEach((id, i) =>
            g(i % 2 ? 3 : 1, 'setzen', mitte(id), RECHTS, { teil: id, dauer: 2, zeit: zeit + i })
          );
          zeit += SR.length;
          g(1, 'haemmern', [xE - 0.3, Y(sP[1]), ob(xE - 0.3) + 0.03], RECHTS, { dauer: 5 });
        }
      );
      schritt(
        'vordeck',
        'Dach',
        'Vordeckbahn ausrollen',
        {
          was: 'Eine Unterspannbahn auf die Schalung, von unten nach oben mit 10 cm Überlappung, nur am oberen Rand geheftet. Sie hält das Haus trocken, bis die Deckung liegt, und fängt später das Schwitzwasser auf.',
          achten: 'Die obere Bahn liegt immer über der unteren, wie Schuppen.',
          fehler: 'Die Bahn straff spannen. Sie braucht etwas Spiel, sonst reißt sie bei Wind an den Klammern.',
          werkzeug: ['Hammertacker', 'Cuttermesser', 'Leiter'],
          material: [`${de((2.2 * (D + VORN) * xE) / cos, 0)} m² Vordeckbahn`],
          minuten: 45,
          setzt: ['vordeck-l', 'vordeck-r'],
        },
        () => {
          bring('vordeck-l', 0, LINKS);
          bring('vordeck-r', 1, RECHTS);
          g(0, 'haemmern', [-0.4, Y(D), ob(0.4) + 0.03], VOR, { dauer: 4 });
        }
      );
      schritt(
        'deckung',
        'Dach',
        blech ? 'Blechtafeln verlegen' : 'Dach eindecken',
        {
          was: blech
            ? `${DE.length} Tafeln vom First bis in die Rinne. Vorn beginnen, jede Tafel greift mit ihrem Falz über die vorige. Befestigt wird mit Haften unter dem Falz, so bleibt die Fläche ohne Loch.`
            : 'Von der Traufe zum First, jede Reihe überdeckt die Nägel der Reihe darunter. Die oberste Reihe wird über den First gelegt und von der Haube gehalten.',
          achten: blech
            ? 'Die erste Tafel liegt genau im rechten Winkel zur Traufe, alle anderen folgen ihr.'
            : 'Die Reihen laufen gerade, mit einer Schnur alle drei Reihen geprüft.',
          fehler: blech
            ? 'Die Tafeln fest durchschrauben. Blech dehnt sich in der Sonne um mehrere Millimeter.'
            : 'Bei Frost decken. Dann brechen die Ränder.',
          sicher: 'Blechkanten schneiden: feste Handschuhe. Bei Wind nicht mit Tafeln aufs Dach.',
          werkzeug: blech
            ? ['Blechschere', 'Falzzange', 'Akkuschrauber', 'Leiter']
            : ['Hammer', 'Cuttermesser', 'Schnur', 'Leiter'],
          material: [
            blech ? `${DE.length} Blechtafeln, zugeschnitten` : `${de((2.1 * (D + VORN) * xE) / cos, 0)} m² Deckung`,
            blech ? 'Haften und Nieten' : 'Pappstifte',
          ],
          leute: 4,
          minuten: 150,
          setzt: DE,
        },
        () => {
          DE.forEach((id, i) => {
            const li = id.startsWith('deckung-l');
            if (i % Math.ceil(DE.length / 2) === 0) bring(id, li ? 0 : 1, li ? LINKS : RECHTS, li ? 2 : 3);
            else
              g(li ? 0 : 1, 'setzen', mitte(id), li ? LINKS : RECHTS, {
                teil: id,
                mit: li ? 2 : 3,
                dauer: 3,
                zeit: zeit++,
              });
          });
          g(0, 'schrauben', [-xE + 0.3, Y(sP[1]), ob(xE - 0.3) + 0.04], LINKS, { dauer: 4 });
        }
      );
    } else {
      schritt(
        'platte1',
        'Dach',
        steg ? 'Die erste Stegplatte' : 'Die erste Dachscheibe',
        {
          was: steg
            ? `Die Platte am Haus reicht bis an die Wand, sie wird aus einer 1,20 m breiten auf ${cm(breit1)} geschnitten. Die Kammern unten mit gelochtem Band schließen, oben mit dichtem. Mit der UV-Seite nach oben auf die Gummiauflagen der Sparren legen; die Kammern laufen mit dem Gefälle. Am First 1 cm Luft lassen, denn Kunststoff dehnt sich in der Sonne.`
            : 'Über Kopf ist nur Verbundsicherheitsglas erlaubt: Bricht eine Scheibe, hält die Folie die Stücke fest. Zu zweit mit Saughebern auf die Gummiauflagen legen, links und rechts mindestens 1 cm Auflage, unten gegen Abrutschen sichern.',
          achten: steg
            ? 'Die Platte liegt überall auf und lässt sich noch einen Fingerbreit schieben.'
            : 'Glas berührt nirgends Holz oder Schrauben, überall liegt Gummi dazwischen.',
          fehler: steg
            ? 'Die Platte direkt festschrauben. Sie knackt bei jeder Wolke und reißt an den Löchern ein.'
            : 'Billiges Einscheibenglas nehmen. Es zerfällt und fällt herunter.',
          sicher: 'Nie auf die Platten treten. Zu zweit arbeiten, eine Person hält die Leiter.',
          werkzeug: steg
            ? ['Akku-Kreissäge mit feinem Blatt', 'Leiter', 'Tuch']
            : ['zwei Saugheber', 'Leiter', 'Handschuhe'],
          material: [
            steg ? `Stegplatte 16 mm, 1,20 m breit, auf ${cm(breit1)} geschnitten` : 'VSG-Scheibe nach Maß',
            'Gummiauflage',
            steg ? 'Kammerbänder' : 'Glasstopper',
          ],
          leute: 3,
          minuten: 45,
          setzt: ['platte-l0'],
        },
        () => {
          bring('platte-l0', 0, LINKS, 1);
          g(2, 'schauen', [-1, Y(sP[0]), 2.2], LINKS, { dauer: 3 });
        }
      );
      schritt(
        'platte2',
        'Dach',
        steg ? 'Die übrigen Stegplatten' : 'Die übrigen Scheiben',
        {
          was: `Feld für Feld weiter, links und rechts im Wechsel, damit das Gerüst gleichmäßig belastet wird. Vorn ein schmaler Streifen über dem Überstand. ${steg ? 'Unter der großen Erle ist Kunststoff die richtige Wahl: Fällt ein Ast, bekommt er eine Delle statt eines Lochs.' : 'Achtung, große Erle: Ein fallender Ast kann auch Sicherheitsglas zerbrechen. Totholz vorher herausschneiden lassen.'}`,
          achten: 'Alle Unterkanten enden auf einer Linie, 4 cm über der Rinne.',
          fehler: 'Die Schutzfolie wochenlang daran lassen. Die Sonne brennt sie fest.',
          sicher: 'Bei Wind aufhören: Eine Platte ist ein Segel.',
          werkzeug: ['Leiter', 'Schnur'],
          material: steg
            ? [
                `1 Stegplatte wie die erste, ${cm(breit1)}`,
                `${2 * (n - 1)} Stegplatten 98 cm breit`,
                '2 Randstreifen aus dem Verschnitt',
              ]
            : [`${2 * n - 1} Scheiben und 2 Randstreifen`],
          leute: 3,
          minuten: 120,
          setzt: [...ids(/^platte-[lr]\d$/).filter(id => id !== 'platte-l0')].sort(
            (p, r) => +p.slice(-1) - +r.slice(-1)
          ),
        },
        () => {
          for (const id of [...ids(/^platte-[lr]\d$/).filter(e => e !== 'platte-l0')].sort(
            (p, r) => +p.slice(-1) - +r.slice(-1)
          ))
            bring(id, id[7] === 'l' ? 0 : 1, id[7] === 'l' ? LINKS : RECHTS, id[7] === 'l' ? 2 : 3);
        }
      );
      schritt(
        'profile',
        'Dach',
        'Deckprofile aufschrauben',
        {
          was: 'Auf jeden Sparren ein Aluprofil mit Gummilippen. Es klemmt beide Plattenränder fest, ohne sie zu durchbohren, und deckt die Fuge ab.',
          achten: 'Die Gummilippen liegen überall an, sind aber nicht platt gedrückt.',
          fehler: 'Die Schrauben anknallen. Die Platten müssen sich darunter bewegen können.',
          werkzeug: ['Akkuschrauber', 'Leiter'],
          material: [`${2 * (n + 1)} Deckprofile`, 'Edelstahlschrauben mit Dichtscheibe'],
          minuten: 60,
          setzt: ids(/^profil-/),
        },
        () => {
          ids(/^profil-/).forEach((id, i) =>
            g(id[7] === 'l' ? 0 : 1, 'setzen', mitte(id), id[7] === 'l' ? LINKS : RECHTS, {
              teil: id,
              dauer: 2,
              zeit: Math.floor(i / 2),
            })
          );
          zeit = n + 2;
          g(0, 'schrauben', [-xE + 0.2, Y(sP[1]), ob(xE - 0.2) + 0.04], LINKS, { dauer: 5 });
          g(1, 'schrauben', [xE - 0.2, Y(sP[1]), ob(xE - 0.2) + 0.04], RECHTS, { dauer: 5 });
        }
      );
    }
    schritt(
      'haube',
      'Dach',
      'Firsthaube und Windbretter',
      {
        was: 'Die Haube deckt die Fuge am First und greift auf jeder Seite 14 cm über die Deckung, mit einem Schaumstreifen darunter gegen Flugschnee. Vorn schließen zwei Windbretter das Dach ab.',
        achten: 'Unter der Haube bleibt ein schmaler Spalt. Dort zieht im Sommer die Hitze ab.',
        fehler: 'Alles luftdicht zukleben. Dann sammelt sich innen das Schwitzwasser.',
        werkzeug: ['Akkuschrauber', 'Blechschere', 'Leiter'],
        material: ['Firsthaube aus Zink', 'Schaumstreifen', '2 Windbretter'],
        minuten: 60,
        setzt: ['wind-l', 'wind-r', 'first-haube'],
      },
      () => {
        bring('wind-l', 0, VOR);
        bring('wind-r', 1, VOR);
        bring('first-haube', 0, VOR, 1, { stand: [0.45, r3(Y(D) + 0.8)], stand2: [-0.45, r3(Y(D) + 0.8)] });
        g(0, 'schrauben', [0.1, Y(D + VORN), ob(0.1) + 0.03], VOR, { dauer: 5 });
      }
    );
    schritt(
      'wandblech',
      'Dach',
      'Anschluss unter dem Hausdach',
      {
        was: `Das Blech liegt unten auf der Deckung und steht 12 cm an der Hauswand hoch, mit Klemmleiste und Dichtband befestigt. Darüber ragt das alte Dach ${cm(wirt.vor)} weit hinaus und hält den Regen ab. Am Haus selbst wird nichts abgeschnitten.`,
        achten: 'Mit der Gießkanne auf das Hausdach regnen lassen: Innen läuft kein Tropfen an der Wand herunter.',
        fehler: 'Nur eine Silikonfuge ziehen. Sie reißt nach dem ersten Winter.',
        sicher: 'Unter dem Überstand ist es eng: Helm auf, langsam arbeiten.',
        werkzeug: ['Blechschere', 'Akkuschrauber', 'Leiter'],
        material: ['Anschlussblech', 'Klemmleiste', 'vorkomprimiertes Dichtband'],
        minuten: 90,
        setzt: ['blech-l', 'blech-r'],
      },
      () => {
        bring('blech-l', 0, LINKS, null, { stand: [r3(-xE - 0.6), r3(Y(0.4))] });
        bring('blech-r', 1, RECHTS, null, { stand: [r3(xE + 0.6), r3(Y(0.4))] });
        g(0, 'schrauben', [-hw * 0.6, Y(0.05), ob(hw * 0.6) + 0.1], LINKS, { dauer: 5 });
        g(1, 'schrauben', [hw * 0.6, Y(0.05), ob(hw * 0.6) + 0.1], RECHTS, { dauer: 5 });
      }
    );
    // ---- walls
    if (!OFFEN) {
      const verschalen = () => {
        const B1 = ids(/^brett-l\d+$/),
          B2 = ids(/^brett-/).filter(id => !B1.includes(id));
        schritt(
          'bretter1',
          'Wände und Tür',
          RAUM ? 'Wände verschalen: die erste Seite' : 'Brüstung verschalen: die erste Seite',
          {
            was: RAUM
              ? `Außen kommen senkrechte Bretter von der Schwelle bis unters Dach, über jede Fuge eine schmale Deckleiste. Die Leiste wird nur in der Mitte geschraubt, dann können die Bretter darunter arbeiten. An der linken Seite sind es ${B1.length} Bretter.`
              : `Außen kommen senkrechte Bretter, 14 cm breit, mit 4 mm Fuge zum Arbeiten. Sie beginnen etwas unter der Schwelle, damit das Wasser abtropft. An der linken Seite sind es ${B1.length} Stück, jedes mit zwei Schrauben oben und unten.`,
            achten: 'Jedes fünfte Brett mit der Wasserwaage prüfen. Kleine Fehler summieren sich.',
            fehler: 'Die Bretter dicht an dicht setzen. Nach dem ersten Regen wölben sie sich.',
            werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Abstandshalter 4 mm'],
            material: [`${B1.length} Bretter 14 × 2 cm`, `${B1.length * 4} Edelstahlschrauben`],
            minuten: 75,
            setzt: B1,
          },
          () => {
            bring(B1[0], 0, LINKS);
            g(0, 'schrauben', [-hw - 0.02, Y(0.15), 0.75], LINKS, { dauer: 4 });
            dann();
            B1.slice(1).forEach((id, i) =>
              g(i % 2 ? 2 : 0, 'setzen', mitte(id), LINKS, { teil: id, dauer: 2, zeit: zeit + i })
            );
            zeit += B1.length;
            g(2, 'wasserwaage', [-hw - 0.02, Y(D * 0.6), 0.5], LINKS, { dauer: 4 });
          }
        );
        schritt(
          'bretter2',
          'Wände und Tür',
          RAUM ? 'Wände: rechts und vorn' : 'Brüstung: rechts und vorn',
          {
            was: `Die übrigen ${B2.length} Bretter${RAUM ? ', vorn oben schräg nach dem Dach geschnitten' : ''}. An den Ecken steht das vordere Brett über das seitliche, so bleibt das Hirnholz des Pfostens trocken.`,
            achten: 'Alle Oberkanten liegen auf einer Linie: eine Latte als Anschlag anklemmen.',
            fehler: 'Das letzte Brett zu schmal werden lassen. Vorher die Breiten so teilen, dass es aufgeht.',
            werkzeug: ['Akkuschrauber', 'Handsäge', 'Latte'],
            material: [`${B2.length} Bretter`, `${B2.length * 4} Edelstahlschrauben`],
            leute: 3,
            minuten: 120,
            setzt: B2,
          },
          () => {
            const R = B2.filter(id => id.startsWith('brett-r')),
              V = B2.filter(id => id.startsWith('brett-v'));
            R.forEach((id, i) => g(i % 2 ? 3 : 1, 'setzen', mitte(id), RECHTS, { teil: id, dauer: 2, zeit: i }));
            V.forEach((id, i) => g(i % 2 ? 2 : 0, 'setzen', mitte(id), VOR, { teil: id, dauer: 2, zeit: i }));
            zeit = Math.max(R.length, V.length);
            g(1, 'schrauben', [hw + 0.02, Y(D * 0.5), 0.75], RECHTS, { dauer: 4 });
            g(0, 'schrauben', [xT + 0.3, Y(D) + 0.02, 0.75], VOR, { dauer: 4 });
          }
        );
      };
      const simse = () => {
        schritt(
          'simse',
          'Wände und Tür',
          'Fensterbänke',
          {
            was: RAUM
              ? 'Unter jedes Fenster kommt außen ein Brett aus hartem Holz, 5 cm über die Wand hinaus und leicht geneigt, unten mit einer Nut als Tropfkante.'
              : 'Auf jeden Riegel eine Bank aus hartem Holz, außen 2 cm über die Bretter hinaus und leicht nach außen geneigt, unten mit einer Nut als Tropfkante.',
            achten: 'Ein paar Tropfen Wasser laufen nach außen ab.',
            fehler: 'Die Tropfnut vergessen. Dann läuft das Wasser unter der Bank zurück ins Holz.',
            werkzeug: ['Handsäge', 'Akkuschrauber'],
            material: [`${ids(/^sims-/).length} Bretter Lärche oder Eiche`],
            minuten: 75,
            setzt: ids(/^sims-/),
          },
          () => {
            ids(/^sims-/).forEach((id, i) =>
              g(i % 2, 'setzen', mitte(id), id.startsWith('sims-v') ? VOR : id.startsWith('sims-r') ? RECHTS : LINKS, {
                teil: id,
                dauer: 3,
                zeit: i,
              })
            );
            zeit = ids(/^sims-/).length;
            g(2, 'streichen', [hw, Y(D / 2), 0.88], RECHTS, { dauer: 4 });
          }
        );
      };
      const FE = wand !== 'steg' && wand !== 'glas' ? ids(/^fluegel-/) : ids(/^scheibe-/),
        jeFeld = Math.round(FE.length / felder.length),
        seite = id => (/-v[lr]/.test(id) ? VOR : /-r/.test(id) ? RECHTS : LINKS);
      const fenster = () => {
        if (RAUM) {
          if (FE.length)
            schritt(
              'fenster1',
              'Wände und Tür',
              'Fenster einsetzen',
              {
                was: `${FE.length > 1 ? 'Jedes Fenster' : 'Das Fenster'} auf zwei Klötze in die Öffnung stellen, mit Keilen ausrichten, durch den Rahmen in Riegel und Pfosten schrauben. Rundum bleibt 1 cm Luft für das Dichtband.`,
                achten: 'Der Flügel bleibt halb offen stehen, ohne auf- oder zuzufallen.',
                fehler: 'Mit Bauschaum festkleben statt schrauben. Nach zwei Wintern sitzt es locker.',
                sicher: 'Glas trägt man hochkant und mit Handschuhen.',
                werkzeug: ['Akkuschrauber', 'Keile', 'Wasserwaage'],
                material: [`${FE.length} Fenster 70 × 65 cm`, 'Dichtband'],
                minuten: 45 * FE.length,
                setzt: FE,
              },
              () => {
                for (const id of FE) bring(id, 0, seite(id), 2);
                g(0, 'schrauben', mitte(FE[0]), seite(FE[0]), { dauer: 5 });
                g(2, 'wasserwaage', mitte(FE[0]), seite(FE[0]), { dauer: 5 });
              }
            );
          return;
        }
        schritt(
          'fenster1',
          'Wände und Tür',
          wand === 'fluegel' ? 'Der erste alte Fensterflügel' : 'Die erste Scheibe',
          {
            was:
              wand === 'fluegel'
                ? `Jeden Flügel messen, nummerieren und seinem Feld zuordnen. Hier ist mit ${de(BY.get(FE[0]).mass[0], 0)} × ${de(BY.get(FE[0]).mass[2], 0)} cm gerechnet, ${jeFeld} je Feld. Auf zwei Klötze stellen, ausrichten, rundum 8 mm Luft lassen und durch den Rahmen schrauben. Die Luft füllt ein Dichtband.`
                : 'Rundum kommt eine Leiste in das Feld, darauf Dichtband, dann die Scheibe auf zwei Klötzen, dann die zweite Leiste. Die Scheibe hat rundum 6 mm Luft.',
            achten: 'Vor dem letzten Anziehen: Die Fugen sind rundum gleich, nichts klemmt.',
            fehler:
              wand === 'fluegel'
                ? 'Alte Farbe trocken abschleifen. Sie kann Blei enthalten: nass schleifen und eine Maske tragen.'
                : 'Die Scheibe ohne Klötze auf das Holz stellen. Sie bekommt Sprünge von unten.',
            sicher: 'Glas trägt man hochkant und mit Handschuhen.',
            werkzeug: ['Akkuschrauber', 'Verglasungsklötze', 'Wasserwaage'],
            material: [wand === 'fluegel' ? `${FE.length} alte Flügel` : `${FE.length} Scheiben`, 'Dichtband 8 mm'],
            minuten: 45,
            setzt: [FE[0]],
          },
          () => {
            bring(FE[0], 0, seite(FE[0]), 2);
            g(0, 'schrauben', mitte(FE[0]), seite(FE[0]), { dauer: 5 });
            g(2, 'halten', mitte(FE[0]), seite(FE[0]), { dauer: 5 });
          }
        );
        schritt(
          'fenster2',
          'Wände und Tür',
          wand === 'fluegel' ? 'Die übrigen Flügel' : 'Die übrigen Scheiben',
          {
            was:
              wand === 'fluegel'
                ? 'Feld für Feld. Zwei Flügel auf jeder Seite bekommen ihre alten Bänder zurück und lassen sich öffnen: Ein Glashaus braucht Luft, auch im Winter an sonnigen Tagen.'
                : 'Feld für Feld. Mindestens ein Fenster auf jeder Seite zum Öffnen einplanen: Ein Glashaus braucht Luft, auch im Winter an sonnigen Tagen.',
            achten: 'Von außen gesehen laufen alle Sprossen und Kanten auf einer Höhe.',
            fehler: 'Alles fest verglasen. Ohne Lüftung wird es im Mai über 40 °C heiß.',
            sicher: 'Bruchglas sofort einsammeln, feste Schuhe tragen.',
            werkzeug: ['Akkuschrauber', 'Klötze', 'Wasserwaage'],
            material: [`${FE.length - 1} ${wand === 'fluegel' ? 'Flügel' : 'Scheiben'}`, 'Dichtband'],
            leute: 4,
            minuten: 240,
            setzt: FE.slice(1),
          },
          () => {
            FE.slice(1).forEach((id, i) =>
              g(i % 2 ? 1 : 0, i < 2 ? 'tragen' : 'setzen', mitte(id), seite(id), { teil: id, dauer: 3, zeit: i })
            );
            FE.slice(1, 3).forEach((id, i) =>
              g(i ? 1 : 0, 'setzen', mitte(id), seite(id), { teil: id, dauer: 3, zeit: i + 1 })
            );
            zeit = FE.length;
            g(0, 'schrauben', mitte(FE[FE.length - 1]), seite(FE[FE.length - 1]), { dauer: 4 });
          }
        );
      };
      if (RAUM) {
        fenster();
        verschalen();
        if (FE.length) simse();
      } else {
        if (bruest === 'holz') {
          verschalen();
          simse();
        }
        fenster();
      }
      schritt(
        'giebel',
        'Wände und Tür',
        RAUM ? 'Giebel innen schließen' : 'Giebeldreiecke schließen',
        {
          was: RAUM
            ? 'Vorn bleiben innen unter dem Dach vier schräge Felder. Aus Pappe eine Schablone schneiden, danach die Platten sägen und gegen die Pfosten schrauben.'
            : 'Vorn bleiben unter dem Dach vier schräge Felder. Aus Pappe eine Schablone schneiden, danach die Scheiben zuschneiden lassen und wie die Fenster in Leisten setzen.',
          achten: 'Die Schablone passt ohne Druck und hat rundum 4 mm Luft.',
          fehler: 'Beide Seiten nach derselben Schablone schneiden, ohne nachzumessen. Kein Gerüst ist ganz gleich.',
          werkzeug: ['Cuttermesser', 'Pappe', 'Akkuschrauber', 'Leiter'],
          material: RAUM ? ['4 Plattenstücke 15 mm'] : ['4 Scheiben nach Schablone', 'Leisten', 'Dichtband'],
          minuten: 90,
          setzt: ids(/^giebel-/),
        },
        () => {
          g(2, 'schneiden', [0.6, vy, 0.8], VOR, { dauer: 5 });
          dann();
          ids(/^giebel-/).forEach((id, i) =>
            g(i % 2, 'setzen', mitte(id), VOR, { teil: id, dauer: 3, zeit: zeit + i })
          );
          zeit += 4;
          g(0, 'schrauben', [0.4, Y(D), zT + 0.2], VOR, { dauer: 4 });
        }
      );
      schritt(
        'tuer',
        'Wände und Tür',
        dbl ? 'Doppeltür einhängen' : 'Tür einhängen',
        {
          was: `Die Schwelle liegt fast eben mit dem Boden, damit man nicht stolpert und mit der Schubkarre hineinkommt. ${dbl ? 'Beide Flügel' : 'Der Türflügel'} mit je drei Bändern an die Pfosten hängen, die Tür geht nach außen auf.`,
          achten: 'Die Tür bleibt in jeder Stellung stehen. Fällt sie zu, ist der Pfosten nicht im Lot.',
          fehler: 'Unten zu wenig Luft lassen. Bei Schnee und Laub geht sie dann nicht mehr auf.',
          werkzeug: ['Akkuschrauber', 'Wasserwaage', 'Keile'],
          material: [`${dbl ? 6 : 3} Bänder`, 'Griff und Riegel', 'Türschwelle aus Lärche'],
          minuten: 90,
          setzt: ['tuerschwelle', ...ids(/^tuer-/)],
        },
        () => {
          bring('tuerschwelle', 1, VOR);
          for (const id of ids(/^tuer-/)) bring(id, 0, VOR, 1);
          g(0, 'schrauben', [-xT + 0.05, Y(D), 1.7], VOR, { dauer: 5 });
          g(1, 'halten', [0, Y(D), 1.1], VOR, { dauer: 5 });
        }
      );
      schritt(
        'fuge',
        'Wände und Tür',
        'Fuge zum Haus schließen',
        {
          was: 'Zwischen altem Haus und neuem Gerüst bleiben ein paar Zentimeter Luft. Hinein kommt ein vorkomprimiertes Dichtband, das von selbst aufgeht, darüber ein Brett, das nur am Wintergarten festgeschraubt ist. So können sich beide Bauten bewegen.',
          achten: 'Das Brett liegt am Haus nur an und ist dort nicht verschraubt.',
          fehler: 'Die Fuge mit Bauschaum füllen und fertig. Er wird in der Sonne bröselig.',
          werkzeug: ['Akkuschrauber', 'Cuttermesser'],
          material: ['Dichtband', '2 Deckbretter'],
          minuten: 45,
          setzt: ['fuge-l', 'fuge-r'],
        },
        () => {
          bring('fuge-l', 0, LINKS);
          bring('fuge-r', 1, RECHTS);
          g(0, 'schrauben', [-hw - 0.02, Y(0.05), 1.2], LINKS, { dauer: 4 });
        }
      );
    }
    // ---- the floor
    if (boden === 'platten') {
      const R = [...new Set(ids(/^bodenplatte-/).map(id => id.split('-')[1]))],
        reihe = j => ids(new RegExp(`^bodenplatte-${j}-`)),
        innen = [0, 1];
      schritt(
        'splitt',
        'Boden',
        'Splitt abziehen',
        {
          was: 'Zwei Rohre als Schienen auf den Schotter legen, 4 cm Splitt dazwischen verteilen und mit einer geraden Latte abziehen. Zur Tür hin 1 cm Gefälle, damit Gießwasser hinausläuft.',
          achten: 'Die Fläche ist glatt wie ein Tisch, und niemand tritt mehr hinein.',
          fehler: 'Den Splitt feststampfen. Er muss locker bleiben, die Platten klopfen sich selbst hinein.',
          werkzeug: ['zwei Rohre', 'Abziehlatte', 'Schaufel'],
          material: [`rund ${de((w - 0.2) * D * 0.04 * 1.6, 1)} t Splitt 2–5`],
          minuten: 60,
          setzt: ['splitt'],
        },
        () => {
          g(3, 'schaufeln', [0.8, Y(D - 0.6), 0.08], innen, { dauer: 6 });
          dann();
          g(0, 'abziehen', [0, Y(1.2), 0.08], innen, { dauer: 7 });
        }
      );
      schritt(
        'platten1',
        'Boden',
        'Die erste Plattenreihe',
        {
          was: `An der Tür mit ganzen Platten beginnen: ${reihe(R[0]).length} Stück, 40 × 40 cm und 4 cm dick, jede rund 15 kg. Senkrecht ablegen, nicht schieben, mit dem Gummihammer auf Höhe klopfen. Die Fuge ist 4 mm breit.`,
          achten: `Die Wasserwaage liegt auf drei Platten ohne zu kippeln. Der Boden liegt in ${cm(BODEN)} Höhe, eben mit der Hintertür.`,
          fehler: 'Mit geschnittenen Stücken an der Tür anfangen. Dort sieht und spürt man jede Kante.',
          sicher: 'Aus den Knien heben, Knieschoner tragen.',
          werkzeug: ['Gummihammer', 'Wasserwaage', 'Schnur', 'Fugenkreuze'],
          material: [`${reihe(R[0]).length} Gehwegplatten 40 × 40`],
          minuten: 45,
          setzt: reihe(R[0]),
        },
        () => {
          reihe(R[0]).forEach((id, i) => g(i % 2 ? 3 : 0, 'legen', mitte(id), innen, { teil: id, dauer: 3, zeit: i }));
          zeit = reihe(R[0]).length;
          g(0, 'klopfen', mitte(reihe(R[0])[2]), innen, { dauer: 4 });
          g(2, 'wasserwaage', mitte(reihe(R[0])[5] || reihe(R[0])[1]), innen, { dauer: 4 });
        }
      );
      const rest = R.slice(1).flatMap(reihe);
      schritt(
        'platten2',
        'Boden',
        'Reihe für Reihe zum Haus',
        {
          was: `Noch ${rest.length} Platten. Die geschnittenen Stücke kommen an die Hauswand, dort wird auch um die beiden Pfostenschuhe ausgeklinkt. Geschnitten wird draußen und nass, wegen des Staubs. Am Schluss Sand in die Fugen kehren.`,
          achten: 'Die Schnur zeigt, ob die Reihen gerade laufen. Lieber jede zweite Reihe prüfen als am Ende alles.',
          fehler: 'Auf dem abgezogenen Splitt knien. Immer von den fertigen Platten aus arbeiten.',
          sicher: 'Beim Schneiden: Staubmaske, Brille, Gehörschutz.',
          werkzeug: ['Gummihammer', 'Trennschleifer', 'Besen'],
          material: [`${rest.length} Gehwegplatten`, 'Fugensand'],
          leute: 3,
          minuten: 210,
          setzt: rest,
        },
        () => {
          rest.forEach((id, i) =>
            g(i % 3 === 2 ? 1 : i % 3 ? 3 : 0, 'legen', mitte(id), innen, {
              teil: id,
              dauer: 1.5,
              zeit: Math.floor(i / 3),
            })
          );
          zeit = Math.ceil(rest.length / 3);
          g(0, 'klopfen', mitte(rest[rest.length - 3]), innen, { dauer: 4 });
        }
      );
    } else if (boden === 'dielen') {
      schritt(
        'lager',
        'Boden',
        'Lagerhölzer ausrichten',
        {
          was: 'Die Lagerhölzer auf Streifen von Dachpappe legen, höchstens 50 cm auseinander, und mit Keilen auf eine Höhe bringen. Darunter bleibt Luft, damit das Holz trocknet.',
          achten: 'Eine lange Latte quer über alle Hölzer wackelt nicht.',
          fehler: 'Die Hölzer in den Schotter eindrücken. Dann stehen sie im Nassen.',
          werkzeug: ['Wasserwaage', 'Keile', 'Akkuschrauber'],
          material: [`${ids(/^lager-/).length} Lagerhölzer 6 × 4,5`],
          minuten: 60,
          setzt: ids(/^lager-/),
        },
        () => {
          ids(/^lager-/).forEach((id, i) => g(i % 2, 'legen', mitte(id), VOR, { teil: id, dauer: 2, zeit: i }));
          zeit = ids(/^lager-/).length;
          g(2, 'wasserwaage', [0, Y(D / 2), 0.1], VOR, { dauer: 4 });
        }
      );
      schritt(
        'dielen',
        'Boden',
        'Dielen verlegen',
        {
          was: `${OFFEN ? 'Von vorn' : 'Von der Tür'} zum Haus, ${ids(/^diele-/).length} Dielen mit 4 mm Fuge, an jedem Lagerholz zwei Schrauben aus Edelstahl. Vorbohren, sonst reißt die Lärche.${OFFEN ? ' Um die Pfosten wird ausgeklinkt, mit 5 mm Luft.' : ''}`,
          achten: 'Die Schraubenköpfe sitzen bündig und in einer Linie.',
          fehler: 'Ohne Fuge verlegen. Beim ersten Gießen quellen die Dielen und drücken sich hoch.',
          werkzeug: ['Akkuschrauber', 'Bohrer', 'Abstandshalter 4 mm'],
          material: [`${ids(/^diele-/).length} Dielen 27 mm`, 'Edelstahlschrauben'],
          minuten: 150,
          setzt: ids(/^diele-/),
        },
        () => {
          ids(/^diele-/).forEach((id, i) => g(i % 2, 'legen', mitte(id), VOR, { teil: id, dauer: 2, zeit: i }));
          zeit = ids(/^diele-/).length;
          g(0, 'schrauben', [0.4, Y(D - 0.3), BODEN], VOR, { dauer: 4 });
        }
      );
    } else
      schritt(
        'kiesboden',
        'Boden',
        OFFEN ? 'Kiesfläche einfüllen' : 'Kiesboden einfüllen',
        {
          was: OFFEN
            ? 'Ein Vlies gegen Unkraut auf den festgestampften Boden legen, darauf 10 cm Kies, bis knapp über das Gelände. Der Platz bleibt auch nach Regen trocken.'
            : 'Ein Vlies gegen Unkraut auf den Schotter legen, darauf 7 cm feinen Kies. Gießwasser versickert, und Kübel stehen nie im Nassen.',
          achten: OFFEN
            ? 'Die Fläche fällt eine Spur vom Haus weg, auf zwei Meter 3 cm.'
            : 'Die Oberfläche liegt einen Zentimeter unter der Türschwelle.',
          fehler: 'Runden Zierkies nehmen. Er rollt unter Stühlen und Füßen weg, kantiger Splitt liegt fest.',
          werkzeug: ['Schaufel', 'Rechen'],
          material: [`rund ${de((w - 0.2) * D * 0.07 * 1.6, 1)} t Splitt`, 'Vlies'],
          minuten: 60,
          setzt: ['kiesboden'],
        },
        () => {
          g(3, 'schaufeln', [0.6, Y(D - 0.6), 0.08], VOR, { dauer: 6 });
          g(0, 'abziehen', [-0.5, Y(1.2), 0.1], VOR, { dauer: 6 });
        }
      );
    const GF = ids(/^feld-/);
    if (GF.length)
      schritt(
        'gelaender',
        'Boden',
        'Geländer einsetzen',
        {
          was: `Vorn zwei Pfosten links und rechts vom Eingang, ${m(bT)} auseinander. Jedes der ${GF.length} Felder wird auf den Böcken zusammengeschraubt: Handlauf, unterer Riegel, Stäbe mit höchstens 12 cm Abstand. Dann als Ganzes zwischen die Pfosten setzen.`,
          achten: 'Der Handlauf läuft ringsum auf einer Höhe, 90 cm über dem Deck.',
          fehler:
            'Den unteren Riegel aufs Deck legen. Mit 8 cm Luft darunter bleibt kein Laub liegen, und das Holz trocknet.',
          werkzeug: ['Akkuschrauber', 'Handsäge', 'Wasserwaage'],
          material: ['Handlauf 10 × 4', 'Riegel 4 × 6', 'Stäbe 3,6 × 3,6', 'Edelstahlschrauben'],
          leute: 3,
          minuten: 40 * GF.length,
          setzt: ['gpfosten-l', 'gpfosten-r', ...GF],
        },
        () => {
          bring('gpfosten-l', 0, VOR);
          bring('gpfosten-r', 1, VOR);
          GF.forEach((id, i) => {
            const nn = id.startsWith('feld-v') ? VOR : id.startsWith('feld-l') ? LINKS : RECHTS;
            if (i < 2) bring(id, i, nn, 2 + i);
            else g(i % 2, 'setzen', mitte(id), nn, { teil: id, mit: 2 + (i % 2), dauer: 3, zeit: zeit++ });
          });
          g(0, 'schrauben', [bT / 2 + 0.1, Y(sV), BODEN + 0.88], VOR, { dauer: 5 });
          g(2, 'wasserwaage', [hw - 0.05, Y(D * 0.6), BODEN + 0.92], RECHTS, { dauer: 5 });
        }
      );
    const TR = ids(/^tritt-/);
    if (BY.has('traufkies'))
      schritt(
        'streifen',
        'Boden',
        'Kiesstreifen und Tritt',
        {
          was: `Rundum einen 30 cm breiten Streifen Kies einfüllen. Regentropfen spritzen darauf nicht hoch, und die Bretter bleiben trocken. Vor die Tür kommen ${TR.length} Trittplatten in Splitt.`,
          achten: 'Der Kies bleibt eine Hand breit unter den Brettern.',
          fehler: 'Erde oder Rasen bis an die Bretter lassen. Dort fault das Holz zuerst.',
          werkzeug: ['Schaufel', 'Rechen', 'Gummihammer'],
          material: [`rund ${de((2 * D + w) * 0.3 * 0.1 * 1.6, 1)} t Kies 16–32`, `${TR.length} Trittplatten 50 × 50`],
          leute: 3,
          minuten: 75,
          setzt: ['traufkies', ...TR],
        },
        () => {
          g(3, 'schaufeln', [hw + 0.17, Y(D * 0.5), 0.03], RECHTS, { dauer: 6 });
          g(1, 'schaufeln', [-hw - 0.17, Y(D * 0.5), 0.03], LINKS, { dauer: 6 });
          TR.forEach((id, i) => g(0, 'legen', mitte(id), VOR, { teil: id, dauer: 3, zeit: i }));
          zeit = TR.length;
          g(0, 'klopfen', mitte(TR[0]), VOR, { dauer: 4 });
        }
      );
    if (BY.has('tonne-l'))
      schritt(
        'tonnen',
        'Boden',
        'Regentonnen anschließen',
        {
          was: `Links und rechts vorn eine Tonne auf festen Grund stellen und das Fallrohr hineinführen. Auf die ${de(2 * (D + VORN) * xE, 0)} m² Dach fallen im Jahr rund ${de(2 * (D + VORN) * xE * 0.65, 0)} m³ Regen, genug für alle Kübel.`,
          achten: 'Die Tonne steht gerade. Voll wiegt sie über 200 kg.',
          fehler: 'Keinen Überlauf vorsehen. Dann läuft das Wasser am Fundament hinunter.',
          werkzeug: ['Säge', 'Akkuschrauber'],
          material: ['2 Regentonnen 200 l', '2 Fallrohre', 'Überlaufschlauch'],
          minuten: 45,
          setzt: ['tonne-l', 'tonne-r', 'rohr-l', 'rohr-r'],
        },
        () => {
          bring('tonne-l', 3, VOR);
          bring('tonne-r', 1, VOR);
          bring('rohr-l', 0, LINKS);
          bring('rohr-r', 0, RECHTS);
        }
      );
    schritt(
      'anstrich',
      'Fertig machen',
      'Holz schützen',
      {
        was: 'Alles Holz außen zweimal mit Öl oder Lasur streichen, die Schnittflächen am Balkenende dreimal: Dort saugt das Holz am stärksten. Die Böcke wegräumen.',
        achten: 'Wassertropfen perlen ab, statt einen dunklen Fleck zu machen.',
        fehler: 'Mit dichtem Lack streichen. Darunter bleibt die Feuchte im Holz, und er blättert ab.',
        sicher: 'Ölgetränkte Lappen ausgebreitet trocknen lassen. Zusammengeknüllt können sie sich selbst entzünden.',
        werkzeug: ['Pinsel', 'Lappen'],
        material: ['5 l Holzöl oder Lasur'],
        leute: 3,
        minuten: 180,
        warten: 24,
        nimmt: ['bock-1', 'bock-2'],
      },
      () => {
        g(2, 'streichen', [xT + 0.3, Y(D) + 0.02, 0.6], VOR, { dauer: 7 });
        g(0, 'streichen', [-hw - 0.02, Y(D * 0.6), 0.5], LINKS, { dauer: 7 });
        g(1, 'streichen', [hw + 0.02, Y(D * 0.4), 0.5], RECHTS, { dauer: 7 });
      }
    );
    if (BY.has('pflanztisch'))
      schritt(
        'einziehen',
        'Fertig machen',
        'Tisch, Bank und Pflanzen',
        {
          was: 'Links der Pflanztisch, rechts die Bank in der Abendsonne, dann ziehen die Kübel ein. Unbeheizt wird es in kalten Nächten innen fast so kalt wie draußen: Oliven halten einige Grad Frost aus, Zitronen nicht. Für sie braucht es einen Frostwächter oder einen Platz im Bungalow.',
          achten: 'Zwischen den Kübeln und dem Glas bleibt eine Hand breit Luft.',
          fehler: 'Im Winter die Sonne unterschätzen. An klaren Tagen lüften, sonst treiben die Pflanzen zu früh aus.',
          werkzeug: ['Sackkarre'],
          material: ['Kübelpflanzen', 'Thermometer mit kleinster und größter Temperatur'],
          leute: 4,
          minuten: 60,
          setzt: ['pflanztisch', 'bank', 'olive', 'zitrone', 'topf-1', 'topf-2'],
        },
        () => {
          bring('pflanztisch', 0, RECHTS, 1);
          bring('bank', 0, LINKS, 1);
          bring('olive', 3, [0, -1]);
          bring('zitrone', 3, [0, -1]);
          bring('topf-1', 2, RECHTS);
          bring('topf-2', 2, RECHTS);
        }
      );
    schritt(
      'fertig',
      'Fertig machen',
      'Prüfen und freuen',
      {
        was: OFFEN
          ? 'Einmal mit der Gießkanne über Dach und Anschluss gehen, an jedem Pfosten rütteln, jede Schraube nachziehen, die sich gelockert hat. Danach die Maße im Plan mit dem echten Bau abgleichen.'
          : 'Einmal mit der Gießkanne über Dach und Fuge gehen, alle Türen und Flügel öffnen, jede Schraube nachziehen, die sich gelockert hat. Danach die Maße im Plan mit dem echten Bau abgleichen.',
        achten:
          'Nach dem ersten Winter noch einmal prüfen: Holz arbeitet, dann sitzen Schrauben und Dichtungen erst richtig.',
        fehler: 'Das Foto vom ersten gemeinsamen Kaffee vergessen.',
        werkzeug: ['Gießkanne', 'Akkuschrauber'],
        material: ['Kaffee und Kuchen'],
        leute: 4,
        minuten: 60,
      },
      () => {
        g(0, 'schauen', [0, Y(D), 1.6], VOR, { dauer: 6 });
        g(1, 'schauen', [0.6, Y(D), 1.8], VOR, { dauer: 6 });
        g(2, 'schauen', [-0.6, Y(D), 1.5], VOR, { dauer: 6 });
        g(3, 'schauen', [1.2, Y(D), 1.7], VOR, { dauer: 6 });
      }
    );
    // the bracing step belongs before the roof's covering but after the rafters: the order above is the building order
    const FL = ids(/^fluegel-/),
      annahmen = [
        { text: `Höhe unter dem Ortgangbrett ${m(f.z)}, Neigung ${grad}°, Überstand ${m(wirt.vor)}`, art: 'modell' },
        { text: 'Hauswand: Bretter auf Holzgerüst (Falko, 22.12.2026)', art: 'gemessen' },
        {
          text: OFFEN
            ? 'Der Boden trägt: gewachsener Boden in 90 cm Tiefe'
            : RAUM
              ? 'Ungedämmt gerechnet. Wird der Raum geheizt, kommt Dämmung in Wand, Dach und Boden dazu'
              : `Alte Fensterflügel ${FL.length ? 'etwa ' + de(BY.get(FL[0]).mass[0], 0) + ' × ' + de(BY.get(FL[0]).mass[2], 0) + ' cm' : 'nicht verwendet'}`,
          art: 'angenommen',
        },
        {
          text: 'Schnee auf dem Dach rund 1 kN/m² (Zone 2, etwa 400 m Höhe); Balkenmaße überschlägig',
          art: 'angenommen',
        },
        { text: 'Arbeitszeiten für geübte Laien', art: 'angenommen' },
      ];
    void zH;
    void zP1;
    void zS1;
    return {
      v: 1,
      typ: q.typ,
      name: OFFEN
        ? VER
          ? 'Veranda am Giebel'
          : 'Vordach am Giebel'
        : RAUM
          ? 'Raum am Giebel'
          : 'Wintergarten am Giebel',
      annahmen,
      teile: T,
      schritte: L,
    };
  }
  return { plan, kiste };
})();
