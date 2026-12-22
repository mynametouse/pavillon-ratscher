// ===================== natur versorgung: how a cable or a pipe gets into the ground, step by step (VSGRABEN, pure) =====================
// Falko, 22.12.2026: „Rohre müssen gegebenenfalls verlegt werden“ – and he wants to watch how things are installed. A trench of thirty metres is the same work all
// along, so the show digs one piece of it (up to 4 m, the longest straight part of the line): stake out, turf aside, dig, sand bed, lay, sand, warning tape, close.
//   VSGRABEN.plan(B, G)   the WERKPLAN (gbau/gb_werk.js) of a built line B; G: gb_mehr_versorgung.js NETZ[o.netz]
// The holes are helpers `loch-…` (gg/gg_loch.js draws them), one passing into the next.
export const VSGRABEN = (() => {
  const de = (v, n = 1) => v.toFixed(n).replace('.', ','),
    r3 = v => Math.round(v * 1000) / 1000;
  function plan(B, N) {
    const o = B.o,
      p = o.f.p,
      L = B.extra.leitung.laenge,
      kabel = N.art === 'kabel',
      T = [],
      S = [],
      cm = Math.round(o.tief * 100);
    // the longest straight part: it lies along x (vs/vs_kern.js ding turns the thing so)
    let b = { l: 0 };
    for (let i = 0; i < p.length - 1; i++) {
      const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      if (l > b.l) b = { l, x: (p[i][0] + p[i + 1][0]) / 2, y: (p[i][1] + p[i + 1][1]) / 2 };
    }
    const W = Math.max(1, Math.min(4, b.l - 0.2)),
      x0 = b.x - W / 2,
      x1 = b.x + W / 2,
      y = b.y,
      br = kabel ? 0.15 : 0.2, // half its width
      V = W * 2 * br * (o.tief + 0.1);
    const teil = (id, name, P, x = {}) => (
        T.push(Object.assign({ id, name, p: P, m: P[0].m, mass: null, kg: 1, lager: 'klein' }, x)),
        id
      ),
      hilf = (id, name, P, x = {}) => teil(id, name, P, Object.assign({ hilf: true }, x)),
      loch = (id, name, tief, nach, von) =>
        hilf(
          'loch-' + id,
          name,
          [{ t: 'box', m: 'sack', a: [x0, x1, y - br, y + br, 0.012, 0.018], g: 'x' }],
          Object.assign({ lager: 'schuett', kg: 0.2, tief }, nach ? { nach: 'loch-' + nach } : {}, von ? { von } : {})
        ),
      haufen = (id, name, m, x, yy, r, kg) =>
        hilf(
          id,
          name,
          [{ t: 'ball', m, c: [x, yy, 0], r, sz: 0.5, det: 2, knorrig: Math.round(r * 90), s: [1.5, 0.8], rot: 0.2 }],
          { lager: 'schuett', kg }
        ),
      g = (wer, art, an, n, zeit, x = {}) =>
        Object.assign({ wer, art, an: an.map(r3), n, teil: null, mit: null, dauer: 5, zeit }, x);
    const schritt = (phase, titel, was, achten, fehler, x) =>
      S.push(
        Object.assign(
          {
            id: 's' + (S.length + 1),
            nr: S.length + 1,
            ph: phase ? 1 : 0,
            phase: phase ? 'Leitung' : 'Vorbereiten',
            titel,
            was,
            achten,
            fehler,
            sicher: '',
            werkzeug: [],
            material: [],
            leute: 2,
            minuten: 30,
            warten: 0,
            setzt: [],
            nimmt: [],
            griffe: [],
          },
          x
        )
      );
    const pf = hilf(
        'pfloecke',
        'Holzpflöcke',
        [x0, x1].map(x => ({
          t: 'pipe',
          m: 'gel_pflock',
          ax: 'z',
          c: [x, y - br - 0.12, 0.06],
          len: 0.48,
          r: 0.02,
          seg: 6,
          cap: true,
        }))
      ),
      sn = hilf('schnur', 'Maurerschnur', [
        { t: 'pipe', m: 'gel_schnur', ax: 'x', c: [b.x, y - br - 0.12, 0.2], len: W, r: 0.004, seg: 4 },
      ]);
    schritt(
      0,
      'Weg abstecken',
      `Die Leitung ist ${de(L)} m lang. Pflöcke und Schnur zeigen, wo der Graben läuft: weit genug von Stämmen und dort, wo später niemand gräbt. Hier ein Stück davon.`,
      'Der Weg hat wenige, weite Bögen. Ein Foto mit Maßband daneben hilft in zehn Jahren.',
      'Quer durch die Wurzeln eines Baums graben.',
      {
        sicher: 'Vor dem Graben klären, ob dort schon etwas liegt.',
        werkzeug: ['Maßband', 'Fäustel', 'Schnur'],
        material: ['Holzpflöcke', 'Maurerschnur'],
        minuten: 20,
        setzt: [pf, sn],
        griffe: [
          g(0, 'messen', [x0, y + br, 0.02], [0, 1], 0),
          g(1, 'halten', [x1, y + br, 0.02], [0, 1], 0),
          g(0, 'haemmern', [x0, y - br - 0.12, 0.28], [0, 1], 1, { teil: pf }),
          g(1, 'haemmern', [x1, y - br - 0.12, 0.2], [0, 1], 1, { teil: sn }),
        ],
      }
    );
    const so = hilf(
        'soden',
        'Rasensoden',
        Array.from({ length: 5 }, (_, i) => ({
          t: 'box',
          m: 'gel_rasen',
          a: [x0 - 0.1, x0 + 0.5, y + br + 0.75, y + br + 1.15, i * 0.06, i * 0.06 + 0.055],
          g: 'x',
        })),
        { lager: 'schuett' }
      ),
      l1 = loch('graben', 'offener Graben', o.tief + 0.1, 'band'),
      au = haufen(
        'aushub',
        'Aushub',
        'gel_erde',
        b.x,
        y - br - 1.05,
        Math.min(1.1, Math.cbrt(V * 1.25)),
        Math.round(V * 1800)
      );
    schritt(
      1,
      'Graben ausheben',
      `Die Grasnarbe abstechen und beiseitelegen. Dann einen Spaten breit und ${cm + 10} cm tief graben. Auf die ganze Länge sind das etwa ${de(L * 2 * br * (o.tief + 0.1), 1)} m³ Erde. Ein kleiner Bagger schafft in einer Stunde, wofür zwei Leute einen Tag brauchen.`,
      `Die Latte über dem Graben und der Zollstock zeigen überall ${cm + 10} cm.`,
      kabel
        ? 'Zu flach graben. Unter 60 cm trifft der Spaten das Kabel später beim Pflanzen.'
        : 'Zu flach graben. Der Frost kommt hier bis etwa 80 cm tief.',
      {
        sicher:
          'Den Aushub einen halben Meter neben die Kante legen. In einen Graben, der tiefer ist als 1,25 m, steigt niemand ohne Absicherung.',
        werkzeug: ['Spaten', 'Schaufel', 'Zollstock'],
        minuten: Math.max(60, L * 25),
        setzt: [so, l1, au],
        griffe: [
          g(0, 'graben', [x0 + 0.5, y, 0], [0, 1], 0, { dauer: 8, teil: l1 }),
          g(1, 'schaufeln', [x1 - 0.5, y, 0], [0, 1], 0, { dauer: 8, teil: au }),
          g(0, 'graben', [b.x, y, 0], [0, 1], 1, { dauer: 7, teil: so }),
        ],
      }
    );
    const sa = haufen('sandhaufen', 'Sand', 'sand', x1 + 0.7, y + 0.9, 0.42, 160);
    schritt(
      1,
      'Bett aus Sand',
      `Den Boden von Steinen befreien und 10 cm Sand einfüllen, glatt abziehen. ${kabel ? 'Ein spitzer Stein drückt sich in zwanzig Jahren durch den Mantel.' : 'Das Rohr liegt dann auf ganzer Länge auf.'}`,
      'Mit der Hand über den Sand streichen: kein Stein, keine Wurzel.',
      'Die Leitung direkt auf den steinigen Grund legen.',
      {
        werkzeug: ['Schaufel', 'Rechen', 'Schubkarre'],
        material: [`${de(L * 2 * br * 0.2, 1)} m³ Sand`],
        minuten: 40,
        setzt: [sa],
        griffe: [
          g(0, 'schaufeln', [x1 - 0.4, y + br, 0], [0, 1], 0, { dauer: 6, teil: sa }),
          g(1, 'abziehen', [b.x, y + br, 0], [0, 1], 1, { dauer: 6 }),
        ],
      }
    );
    const r = kabel ? 0.014 : Math.max(0.016, o.q / 2000 + 0.004),
      ro = hilf('rohr', N.name, [
        {
          t: 'pipe',
          m: o.netz === 'ab' ? 'ofenstein' : 'sack',
          ax: 'x',
          c: [b.x, y, 0.02 + r],
          len: W,
          r,
          seg: 10,
          cap: true,
        },
      ]),
      en = teil('enden', 'Enden im Schutzrohr', B.parts.slice(), { kg: 2 });
    schritt(
      1,
      kabel ? 'Kabel einlegen' : 'Rohr einlegen',
      kabel
        ? 'Das Kabel locker in leichten Wellen hineinlegen, nicht spannen. An beiden Enden kommt es in einem Schutzrohr nach oben.'
        : `Das Rohr abrollen und hineinlegen, mit etwas Gefälle zu einem Ende hin. Dort sitzt ein Hahn zum Entleeren. An beiden Enden kommt es in einem Schutzrohr nach oben.`,
      kabel
        ? 'Kein Bogen ist enger als der Kreis um einen Eimer.'
        : 'Vor dem Zuschütten einen Tag unter Druck stehen lassen. Jede Verbindung bleibt trocken.',
      kabel
        ? 'Eine Verbindung im Boden machen. Besser ein Kabel in einem Stück kaufen.'
        : 'Das Rohr knicken. Die Stelle reißt im ersten Winter.',
      {
        sicher:
          o.netz === 'ac230'
            ? 'Anschließen und messen darf nur eine Elektrofachkraft. Bis dahin steckt nirgends ein Stecker.'
            : '',
        werkzeug: [kabel ? 'Kabeltrommel' : 'Rohrschere', 'Handschuhe'],
        material: [`${Math.ceil(L + 2)} m ${N.reihe}`],
        minuten: 40,
        setzt: [ro],
        griffe: [
          g(0, 'legen', [x0 + 0.4, y, 0.03], [0, 1], 0, {
            teil: ro,
            mit: 1,
            an2: [x1 - 0.4, y, 0.03].map(r3),
            n2: [0, 1],
          }),
          g(0, 'schauen', [x0 + 0.6, y, 0.05], [0, 1], 1),
        ],
      }
    );
    const l2 = loch('band', 'halb verfüllter Graben', 0.3, null, 0.3),
      ba = hilf('warnband', 'Warnband', [
        { t: 'box', m: 'gel_schnur', a: [x0, x1, y - 0.045, y + 0.045, 0.018, 0.022], g: 'x' },
      ]);
    schritt(
      1,
      'Sand darüber, dann das Warnband',
      'Noch einmal 10 cm Sand auf die Leitung, dann Erde bis 30 cm unter dem Rasen. Darauf kommt das Band. Wer hier irgendwann gräbt, trifft zuerst das Band und nicht die Leitung.',
      'Das Band liegt genau über der Leitung.',
      'Das Band weglassen, weil man sich den Weg schon merken wird.',
      {
        werkzeug: ['Schaufel', 'Stampfer'],
        material: [`${Math.ceil(L)} m Trassenwarnband`],
        minuten: 40,
        setzt: [l2, ba],
        nimmt: [l1, ro, sa],
        griffe: [
          g(0, 'schaufeln', [x0 + 0.6, y + br, 0], [0, 1], 0, { dauer: 6, teil: l2 }),
          g(1, 'stampfen', [x1 - 0.6, y, 0], [0, 1], 0, { dauer: 6 }),
          g(1, 'legen', [b.x, y, 0.02], [0, 1], 1, { teil: ba }),
        ],
      }
    );
    schritt(
      1,
      'Zuschütten und Rasen auflegen',
      'Den Rest der Erde in zwei Lagen einfüllen und jede antreten. Die Soden wieder auflegen und angießen. Nach zwei Regengüssen ist vom Graben nichts mehr zu sehen.',
      'Die Soden stehen einen Fingerbreit über dem Rasen, sie sacken noch.',
      'Alles auf einmal hineinschieben. Der Graben setzt sich dann im Winter zur Rinne.',
      {
        werkzeug: ['Schaufel', 'Stampfer', 'Gießkanne'],
        minuten: Math.max(40, L * 8),
        setzt: [en], // (the two ends stand far apart: they are simply there)
        nimmt: [l2, ba, au, so, pf, sn],
        griffe: [
          g(0, 'schaufeln', [x0 + 0.7, y - br, 0], [0, 1], 0, { dauer: 7 }),
          g(1, 'stampfen', [x1 - 0.7, y, 0], [0, 1], 0, { dauer: 7 }),
          g(0, 'giessen', [b.x, y, 0], [0, 1], 1),
        ],
      }
    );
    return {
      v: 1,
      typ: B.typ,
      name: N.name + ' verlegen',
      annahmen: [
        { text: `Gezeigt ist ein Stück von ${de(W)} m. Der ganze Graben ist ${de(L)} m lang.`, art: 'modell' },
        { text: 'Arbeitszeiten für Ungeübte mit dem Spaten, ohne Bagger.', art: 'angenommen' },
      ],
      teile: T,
      schritte: S.map(s => Object.assign(s, { minuten: Math.round(s.minuten / 5) * 5 })),
      platz: null,
    };
  }
  return { plan };
})();
if (typeof window !== 'undefined') window.VSGRABEN = VSGRABEN;
