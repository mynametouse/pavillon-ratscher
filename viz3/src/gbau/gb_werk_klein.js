// ===================== echt-bauen werkplan: the small things step by step (GBWKLEIN, pure) =====================
// A raised bed, a compost, a fire place, a swing … : three to eight steps each, every one with its own order, texts and helpers. The parts
// are taken by their names (gbau/gb_bau.js: K.teil); the tools – components, grips, helper pieces – come from gbau/gb_werk.js, which
// calls GBWKLEIN.plan(W, K). What the model does not draw (ground sleeves, fleece, a foundation) is said in the text („nicht gezeichnet“).
import { TIERWERK } from './gb_werk_tierchen.js'; // natur-tierchen
import { GBWTEXT } from './gb_werk_texte.js';
import { GBHIRNWERK } from './gb_hirn_werk.js'; // natur-hirnholz
import { VSWERK } from '../vs/vs_werk.js'; // natur-versorgung
export const GBWKLEIN = (() => {
  const { S, de, m, cm, zahl, Zahl, kg, m3 } = GBWTEXT;
  const BAND = 'Maßband',
    WW = 'Wasserwaage',
    AS = 'Akkuschrauber',
    SAEGE = 'Akku-Kreissäge',
    HUELSE =
      'Die Hülse mit dem bloßen Hammer einschlagen. Ein Klotz gehört dazwischen, sonst passt der Pfosten nicht mehr hinein.';
  let K = null; // the tools, for one call
  // ---------------------------------------------------------------- what they share ----------------------------------------------------------------
  // f(X, T) fills the film and returns the components that are set
  function schritt(W, id, ph, text, leute, f, x = {}) {
    const X = K.film(),
      setzt = f(X, W.leute(leute)) || [];
    return W.schritt(id, ph, text, Object.assign({ setzt, film: X }, x));
  }
  // what still stands around goes with the last step
  const alles = W => {
    const L = [...W.hilf.keys()];
    W.hilf.clear();
    return L;
  };
  const hv = t => K.huelleVon(t.p || t),
    mv = t => K.mitte(hv(t));
  // outwards, across the longer side
  const aussen = t => {
    const h = hv(t),
      c = K.mitte(h);
    return h[1] - h[0] > h[3] - h[2] ? [0, Math.sign(c[1]) || 1] : [Math.sign(c[0]) || 1, 0];
  };
  const einzeln = (W, P, id, name, x) =>
    P.map((p, i) => W.teil(P.length > 1 ? id + '-' + (i + 1) : id, P.length > 1 ? name + ' ' + (i + 1) : name, [p], x));
  const rahmen = o => [-o.w / 2, o.w / 2, -o.d / 2, o.d / 2];
  // the first step: measure the place, set up the sawhorses, cut. x: { saegen, minuten, haufen: m³ of sods, pflock: [pegs] }
  function platz(W, R, text, x = {}) {
    const Sg = [Math.min(R[1], R[0] + 0.9), R[3] + 1.7];
    W.platz = {
      saege: Sg.map(K.r3),
      misch: [K.r3(R[1] + 1.4), K.r3(R[3] + 0.5)],
      aushub: [K.r3(R[0] - 1.2), K.r3((R[2] + R[3]) / 2)],
    };
    return schritt(
      W,
      'platz',
      0,
      text,
      x.haufen ? 3 : 2,
      (X, T) => {
        const L = [],
          b = x.saegen === false ? null : K.boecke(W, Sg),
          H = x.haufen ? K.haufen(W, W.platz.aushub, x.haufen) : null;
        X.mal(
          K.griff(T[0], 'messen', [R[0], R[3], 0.02], [-0.4, 1], {
            mit: T[1],
            an2: [R[1], R[3], 0.02],
            n2: [0.4, 1],
          })
        );
        if (H) {
          const e = [W.platz.aushub[0] + H.p[0].r * 0.8, W.platz.aushub[1], 0.1];
          X.mal(
            K.griff(T[0], 'graben', [R[0] + 0.3, R[3] - 0.1, 0], [0, 1], { dauer: 7 }),
            K.griff(T[1], 'graben', [R[1] - 0.3, R[3] - 0.1, 0], [0, 1], { dauer: 7 }),
            K.griff(T[2], 'schaufeln', e, [1, 0], { teil: H.id, dauer: 7 })
          );
          L.push(H);
        }
        if (b) {
          X.mal(K.griff(T[1], 'holen', [Sg[0], Sg[1], 0.7], [0, 1], { teil: b.id }));
          X.mal(
            K.griff(T[1], 'setzen', [Sg[0], Sg[1], 0.7], [0, 1], { teil: b.id, ort: 'saege' }),
            K.griff(T[0], 'messen', [Sg[0] - 0.55, Sg[1], 0.78], [0, 1], { ort: 'saege' })
          );
          X.mal(
            K.griff(T[0], 'saegen', [Sg[0] - 0.55, Sg[1], 0.78], [0, 1], { ort: 'saege' }),
            K.griff(T[1], 'halten', [Sg[0] + 0.45, Sg[1], 0.78], [0, 1], { ort: 'saege' })
          );
          L.push(b);
        }
        if (x.mehr) L.push(...x.mehr(X, T));
        return L;
      },
      { minuten: x.minuten || 60 }
    );
  }
  // posts in ground sleeves: the first exactly, the others after a string
  const pfosten = (X, T, L) => {
    const fuss = t => [mv(t)[0], mv(t)[1], 0.05],
      hoch = t => [mv(t)[0], mv(t)[1], 1.1];
    X.mal(
      K.griff(T[0], 'haemmern', fuss(L[0]), [0, 1]),
      T[1] != null && K.griff(T[1], 'wasserwaage', fuss(L[0]), [1, 0.2])
    );
    K.serie(X, L, T, {
      art: 'setzen',
      pruef: 'wasserwaage',
      n: [0, 1],
      an: t => [hoch(t), hoch(t)],
      orte: t => [fuss(t)],
    });
    return L;
  };
  // boards one above the other or side by side, each screwed at both ends
  const bretter = (X, T, L, n = aussen, x = {}) => {
    K.serie(X, L, T, Object.assign({ art: 'setzen', pruef: 'wasserwaage', n, n2: n }, x));
    return L;
  };
  // a volume filled in layers from below
  const lagen = (W, P, n, id, name) => {
    const h = hv(P);
    return K.bahnen(P, 'z', K.raster(h[4], h[5], (h[5] - h[4]) / n)).map((p, i) =>
      W.teil(id + '-' + (i + 1), name + ', Lage ' + (i + 1), p, { mass: null, lager: 'schuett' })
    );
  };
  const schuetten = (X, T, L, h) => {
    L.forEach((t, i) => {
      const z = hv(t)[5];
      X.mal(
        K.griff(T[0], 'schaufeln', [h[0] + (h[1] - h[0]) * 0.3, h[3], z], [0, 1], {
          teil: t.id,
          dauer: i ? 4 : 6,
          schnell: i > 0,
        }),
        T[1] != null &&
          K.griff(T[1], 'schaufeln', [h[0] + (h[1] - h[0]) * 0.7, h[3], z], [0, 1], {
            dauer: i ? 4 : 6,
            schnell: i > 0,
          })
      );
    });
    X.mal(K.griff(T[0], 'abziehen', [(h[0] + h[1]) / 2, h[3], hv(L[L.length - 1])[5]], [0, 1]));
    return L;
  };
  const pflanzen = (X, T, L) => {
    for (let i = 0; i < L.length; i += 2)
      X.mal(
        [L[i], L[i + 1]].map(
          (t, j) =>
            t &&
            K.griff(T[j], 'setzen', mv(t), [Math.sign(mv(t)[0]) * 0.2, Math.sign(mv(t)[1]) || 1], {
              teil: t.id,
              dauer: i ? 3 : 5,
              schnell: i > 0,
            })
        )
      );
    X.mal(K.griff(T[0], 'giessen', mv(L[0]), [0, 1]));
    return L;
  };
  const summe = (P, i) => P.reduce((s, p) => s + (i == null ? K.vol(p) : K.enden(p).l), 0);
  const BAU = {};
  // ---------------------------------------------------------------- raised bed ----------------------------------------------------------------
  BAU.hochbeet = W => {
    const { o } = W,
      R = rahmen(o),
      Bo = W.nimm('Bohle'),
      E = W.nimm('Eckpfosten'),
      Mi = W.nimm('Mittelpfosten'), // v25-praxis
      Ra = W.nimm('Randbrett'),
      Er = W.nimm('Erde'),
      Pf = W.nimm('Pflanze'),
      h = hv(Bo)[5],
      n = Math.max(2, Math.round(h / 0.16)),
      NAME = { h: 'hinten', v: 'vorn', l: 'links', r: 'rechts' },
      reihe = [];
    for (const k of ['h', 'v', 'l', 'r'])
      K.bahnen(
        Bo.filter(p => p.bg === k),
        'z',
        K.raster(0, h, h / n)
      ).forEach((p, i) => (reihe[i] = [...(reihe[i] || []), { k, p }]));
    const bohlen = i => reihe[i].map(q => W.teil(`bohle-${q.k}-${i + 1}`, `Bohle ${NAME[q.k]}, Reihe ${i + 1}`, q.p));
    platz(
      W,
      R,
      S(
        'Platz wählen, Bohlen zuschneiden',
        `Das Beet braucht ${de(o.w)} × ${m(o.d)} in der Sonne und ringsum einen halben Meter Platz zum Arbeiten. Die Grasnarbe abstechen und beiseitelegen, sie kommt später hinein. Dann für jede Seite ${zahl(n)} Bohlen sägen, ${m(o.w)} für die langen und ${m(o.d - 0.08)} für die kurzen.`,
        'Vom Rand aus reicht der Arm bis zur Mitte. Ist das Beet breiter als 1,2 m, kommt man dort nie an.',
        'Das Beet unter einen Baum stellen. Dort fehlen Licht und Regen, und seine Wurzeln wachsen von unten hinein.',
        '',
        ['Spaten', BAND, SAEGE, 'zwei Böcke'],
        [
          `${Math.ceil(n * 2 * (o.w + o.d))} m Bohlen 4 × ${de((h / n) * 100, 0)} cm`,
          `${4 + Mi.length} Kanthölzer 7 × 7, ${cm(hv(E)[5])}`,
        ]
      ),
      { haufen: o.w * o.d * 0.06, minuten: 90 }
    );
    schritt(
      W,
      'rahmen',
      1,
      S(
        'Der unterste Rahmen',
        'Zuerst ein engmaschiges Drahtgitter über die ganze Fläche spannen, es hält die Wühlmäuse draußen (nicht gezeichnet). Darauf die ersten vier Bohlen zum Rechteck legen und an den Ecken mit je zwei Schrauben verbinden.',
        `Beide Diagonalen messen ${m(Math.hypot(o.w, o.d))}, und die Wasserwaage liegt auf allen vier Bohlen gerade.`,
        'Den Rahmen auf den buckligen Boden stellen. Jede weitere Reihe wird dann genauso schief.',
        '',
        [AS, WW, BAND, 'Spaten', 'Drahtschere'],
        [`${de(o.w * o.d * 1.2, 1)} m² Wühlmausgitter`, '8 Edelstahlschrauben 6 × 120']
      ),
      2,
      (X, T) => {
        const L = bretter(X, T, bohlen(0));
        X.mal(
          K.griff(T[0], 'messen', [R[0], R[3], h / n], [-0.5, 1], {
            mit: T[1],
            an2: [R[1], R[2], h / n],
            n2: [0.5, -1],
          })
        );
        return L;
      },
      { minuten: 45 }
    );
    schritt(
      W,
      'reihen',
      1,
      S(
        'Eckpfosten und weitere Reihen',
        `In jede Ecke innen einen Pfosten 7 × 7 cm stellen und von außen festschrauben${Mi.length ? `, dazu ${Mi.length === 2 ? 'einen in die Mitte jeder langen Seite' : `${zahl(Mi.length / 2)} an jede lange Seite`}` : ''}. Dann ${n === 2 ? 'die zweite Reihe' : `noch ${zahl(n - 1)} Reihen`} aufsetzen, jede Bohle an beiden Enden mit zwei Schrauben in den Pfosten.`,
        'Die Fugen laufen ringsum auf gleicher Höhe, und jede Ecke steht senkrecht.',
        `Nur die Bohlen untereinander verschrauben. Nasse Erde drückt kräftig nach außen, dagegen hilft nur der Pfosten${Mi.length ? ', und ohne den in der Mitte bekommt die lange Seite einen Bauch' : ''}.`,
        '',
        [AS, WW, 'Schraubzwingen'],
        [`${(n - 1) * 16 + 8 + Mi.length * n * 2} Edelstahlschrauben 6 × 100`]
      ),
      3,
      (X, T) => {
        const P = [...einzeln(W, E, 'eckpfosten', 'Eckpfosten'), ...einzeln(W, Mi, 'mittelpfosten', 'Mittelpfosten')],
          L = reihe.slice(1).flatMap((_, i) => bohlen(i + 1));
        // (v25-praxis: a post in the middle of a side looks out through that side)
        const raus = t =>
          /^mittel/.test(t.id) && o.w >= o.d ? [0, Math.sign(mv(t)[1]) || 1] : [Math.sign(mv(t)[0]) || 1, 0];
        K.serie(X, P, T, { art: 'setzen', n: raus, orte: t => [mv(t)] });
        bretter(X, T, L, aussen, { schnell: true });
        return [...P, ...L];
      },
      { minuten: 30 + n * 20 }
    );
    schritt(
      W,
      'rand',
      1,
      S(
        'Folie einziehen, Rand aufschrauben',
        'Die Innenseiten mit Noppenbahn auskleiden, die Noppen zum Holz, und oben antackern. Sie ist nicht gezeichnet. Darauf die vier Randbretter schrauben: Sie decken die Folie ab, und man kann sich beim Jäten aufstützen.',
        'Keine Schraube steht vor. Hier streift später jeder mit dem Arm entlang.',
        'Auch den Boden mit Folie auslegen. Dann steht das Wasser im Beet, und die Wurzeln faulen.',
        '',
        [AS, 'Tacker', 'Cuttermesser', 'Schleifklotz'],
        [`${de(2 * (o.w + o.d) * h * 1.1, 1)} m² Noppenbahn`, `${de(summe(Ra, 1))} m Brett 10 × 3`]
      ),
      2,
      (X, T) => {
        X.mal(
          K.griff(T[0], 'schneiden', [R[0] + 0.5, R[3], h], [0, 1]),
          K.griff(T[1], 'haemmern', [R[1] - 0.5, R[3], h], [0, 1])
        );
        return bretter(X, T, einzeln(W, Ra, 'randbrett', 'Randbrett'));
      },
      { minuten: 60 }
    );
    schritt(
      W,
      'fuellen',
      2,
      S(
        'In Schichten füllen',
        `Zuerst ${hv(Er)[4] > 0.1 ? cm(hv(Er)[4]) + ' Äste und Strauchschnitt, darauf' : 'eine dünne Lage Reisig, darauf'} die Grasnarbe mit den Halmen nach unten und Laub. Dann Erde und reifen Kompost gemischt, ${m3(summe(Er))} in drei Lagen. Jede Lage leicht antreten.`,
        'Die Erde steht eine Handbreit unter dem Rand. Im ersten Jahr sackt sie noch um rund zehn Zentimeter.',
        'Die Soden mit dem Gras nach oben einlegen. Sie wachsen einfach weiter.',
        'Die Schubkarre nur halb voll laden. Nasse Erde wiegt mehr, als sie aussieht.',
        ['Schaufel', 'Schubkarre', 'Rechen'],
        ['Äste und Laub', `${m3(summe(Er))} Erde und Kompost`]
      ),
      2,
      (X, T) => schuetten(X, T, lagen(W, Er, 3, 'erde', 'Erde'), hv(Er)),
      { minuten: 120, nimmt: W.weg('grube') }
    );
    schritt(
      W,
      'pflanzen',
      3,
      S(
        'Pflanzen und angießen',
        `Hohes auf die Nordseite, sonst steht der Salat im Schatten, und Rankendes an den Rand. ${Pf.length} Pflanzen setzen, Tomaten einen halben Meter auseinander, alles andere eine Handspanne, andrücken und kräftig angießen. Tomaten, Zucchini und Bohnen erst nach dem 15. Mai, vorher holt sie der Frost. Zum Schluss die Böcke wegräumen.`,
        'Leicht am Blatt ziehen: Sitzt die Pflanze fest, hat sie Halt in der Erde.',
        'Im ersten Jahr Salat hineinsetzen. Frischer Kompost ist zu kräftig für ihn, Tomaten, Kohl und Kürbis lieben ihn.',
        '',
        ['Pflanzkelle', 'Gießkanne'],
        [`${Pf.length} Jungpflanzen`]
      ),
      2,
      (X, T) => pflanzen(X, T, einzeln(W, Pf, 'pflanze', 'Pflanze', { kg: 0.3, mass: null, lager: 'klein' })),
      { minuten: 45, nimmt: alles(W) }
    );
    W.annahme('Wühlmausgitter, Noppenbahn und die untere Schicht aus Ästen sind nicht gezeichnet.');
  };
  // ---------------------------------------------------------------- compost ----------------------------------------------------------------
  BAU.kompost = W => {
    const { o } = W,
      R = rahmen(o),
      P = W.nimm('Pfosten'),
      La = W.nimm('Latte'),
      Fu = W.nimm('Füllung'),
      Pf = W.nimm('Pflanze'),
      n = P.length / 2,
      v = La.filter(p => p.bg === 'v'),
      h = La.filter(p => p.bg === 'h'),
      q = La.filter(p => /^q/.test(p.bg)),
      hp = hv(P)[5];
    platz(
      W,
      R,
      S(
        'Platz wählen, Latten zuschneiden',
        `Der Kompost steht direkt auf der Erde, im Halbschatten und nah am Beet. Auf ${de(o.w)} × ${m(o.d)} die Grasnarbe abstechen und den Boden mit der Grabegabel lockern. Dann ${zahl(P.length)} Pfosten von ${cm(hp)} und die Latten sägen.`,
        'Nichts trennt den Haufen vom Boden. Von unten kommen die Regenwürmer, und die machen die Arbeit.',
        'Auf Platten oder Folie bauen. Wasser staut sich, und die Würmer bleiben weg.',
        '',
        ['Spaten', 'Grabegabel', BAND, SAEGE],
        [`${P.length} Kanthölzer 7 × 7, ${cm(hp)}`, `${Math.ceil(summe(La, 1) * 1.05)} m Latten 10 × 2,4`]
      ),
      { minuten: 75 }
    );
    schritt(
      W,
      'pfosten',
      1,
      S(
        `${Zahl(P.length)} Pfosten setzen`,
        `Für jeden Pfosten eine Einschlaghülse senkrecht in den Boden treiben, hinten und vorn je ${zahl(n)}, im Abstand von ${m(o.w / (n - 1))}. Die Hülsen sind nicht gezeichnet. Die Pfosten hineinstellen und seitlich verschrauben.`,
        'Beide Reihen stehen gerade, und alle Köpfe liegen auf einer Höhe. Eine Schnur zeigt es.',
        HUELSE,
        '',
        ['Vorschlaghammer', 'Schlagklotz', WW, AS, 'Schnur'],
        [`${P.length} Einschlaghülsen 71 × 71, 75 cm`]
      ),
      2,
      (X, T) => pfosten(X, T, einzeln(W, P, 'pfosten', 'Pfosten')),
      { minuten: 20 + P.length * 15 }
    );
    schritt(
      W,
      'latten',
      2,
      S(
        'Rückwand und Trennwände',
        `Unten beginnen und Latte über Latte schrauben, je ${zahl(h.length)} an Rückwand und Querwände. Ein Klotz von 4 cm als Lehre hält den Abstand. Durch die Lücken bekommt der Haufen Luft.`,
        'Alle Latten einer Reihe liegen auf gleicher Höhe, und keine Kante steht über den Pfosten hinaus.',
        'Die Wände dicht machen. Ohne Luft fault der Kompost, statt zu verrotten, und riecht.',
        '',
        [AS, WW, 'Klotz 4 cm'],
        [`${(h.length + q.length) * 4} Edelstahlschrauben 5 × 50`]
      ),
      3,
      (X, T) =>
        bretter(
          X,
          T,
          [...h, ...q].map((p, i) =>
            W.teil(
              'latte-' + (i + 1),
              i < h.length ? 'Latte Rückwand ' + (i + 1) : 'Latte Trennwand ' + (i - h.length + 1),
              [p]
            )
          )
        ),
      { minuten: 30 + (h.length + q.length) * 4 }
    );
    schritt(
      W,
      'vorn',
      2,
      S(
        'Vorn nur halb hoch',
        `Vorn genügen ${zahl(v.length)} Latten bis ${cm(hv(v)[5])} Höhe. So reicht die Grabegabel hinein, und der Haufen fällt trotzdem nicht heraus. Die oberste nur mit einer Schraube je Seite befestigen, dann ist sie zum Umsetzen schnell ab.`,
        'Mit der Gabel probieren: Der Stiel stößt nirgends an.',
        'Die Vorderseite so hoch bauen wie die Rückwand. Dann muss jede Gabel über Schulterhöhe.',
        '',
        [AS, WW],
        [`${v.length * 4} Edelstahlschrauben 5 × 50`]
      ),
      2,
      (X, T) => bretter(X, T, einzeln(W, v, 'latte-vorn', 'Latte vorn')),
      { minuten: 30 }
    );
    schritt(
      W,
      'befuellen',
      3,
      S(
        'Die erste Kammer füllen',
        `Unten eine Handbreit Zweige, sie lassen Luft hinein. Darauf im Wechsel Grünes, also Rasenschnitt und Küchenreste, und Trockenes: Laub, Stroh, Pappe. ${n > 2 ? 'Ist die erste Kammer voll, wird sie in die nächste umgesetzt.' : 'Alle paar Monate einmal umsetzen.'}`,
        'Eine Handvoll fühlt sich an wie ein ausgedrückter Schwamm: feucht, aber es tropft nicht.',
        'Den Rasenschnitt eines ganzen Sommers dick aufeinanderwerfen. Er wird zu einem nassen, stinkenden Klumpen.',
        '',
        ['Grabegabel', 'Schubkarre'],
        ['Zweige, Laub, Gartenabfälle']
      ),
      2,
      (X, T) => {
        const L = K.gruppen(Fu).map(([k, p], i) =>
          W.teil('fuellung-' + (i + 1), 'Kompost, Kammer ' + (+k + 1), p, { mass: null, lager: 'schuett' })
        );
        L.forEach((t, i) =>
          X.mal(
            K.griff(T[0], 'schaufeln', [mv(t)[0], R[3], 0.6], [0, 1], { teil: t.id }),
            !i && K.griff(T[1], 'schaufeln', [mv(t)[0] + 0.4, R[3], 0.6], [0.2, 1])
          )
        );
        X.mal(T.map((w, i) => K.griff(w, 'schauen', [mv(L[0])[0] + i * 0.5, R[3], 0.6], [0, 1])));
        return L;
      },
      { minuten: 30, nimmt: alles(W) }
    );
    if (Pf.length) for (const p of Pf) W.frei.add(p.von_);
    W.annahme('Die Einschlaghülsen der Pfosten sind nicht gezeichnet.');
  };
  // ---------------------------------------------------------------- fire place ----------------------------------------------------------------
  BAU.feuerstelle = W => {
    const { o } = W,
      R = rahmen(o),
      Ki = W.nimm('Kiesbett'),
      St = W.nimm('Stein'),
      As = W.nimm('Asche'),
      Sc = K.gruppen(W.nimm('Scheit')), // natur-aussen: a log is wood, bark and its charred head
      Gl = W.nimm('Glut'),
      Kl = W.nimm('Sitzklotz'),
      Hs = W.nimm('Holzstapel'),
      r = o.w / 2,
      flaeche = Math.PI * r * r,
      hs = hv(St),
      ring = Math.max(hs[1], -hs[0]) - (hs[5] - hs[4]) / 2;
    platz(
      W,
      R,
      S(
        'Platz wählen, Kreis abstecken',
        `In der Mitte einen Pflock einschlagen, eine Schnur von ${m(r)} daran binden und mit einem Stock am anderen Ende einmal herumgehen. Das gibt einen sauberen Kreis von ${m(2 * r)}.`,
        'Nach oben ist der Himmel frei. Zu Hütte, Hecke und Holzstapel sind es gut fünf Meter, zum Wald weit mehr.',
        'Die Feuerstelle dorthin legen, wo der Wind den Rauch aufs Haus treibt. Vorher an zwei Abenden darauf achten.',
        'Vorher bei der Gemeinde fragen, ob und wo ein offenes Feuer erlaubt ist. Bei Waldbrandgefahr bleibt es immer aus.',
        ['Hammer', 'Schnur', BAND],
        ['1 Pflock', `${m(r)} Schnur`]
      ),
      {
        saegen: false,
        minuten: 30,
        mehr: (X, T) => {
          const p = W.teil(
              'pflock',
              'Pflock in der Mitte',
              [K.box('holz', -0.025, 0.025, -0.025, 0.025, 0, 0.3, 'z')],
              {
                hilf: 'schnur',
                kg: 0.5,
              }
            ),
            s = W.teil(
              'schnur',
              'Schnur',
              [{ t: 'pipe', m: 'bl_gelb', ax: 'x', c: [K.r3(r / 2), 0, 0.2], len: K.r3(r), r: 0.004 }],
              {
                hilf: 'schnur',
                kg: 0.1,
                mass: null,
                lager: 'klein',
              }
            );
          X.mal(K.griff(T[0], 'haemmern', [0, 0, 0.3], [0, 1], { teil: p.id }));
          X.mal(
            K.griff(T[1], 'messen', [r, 0, 0.2], [1, 0], { teil: s.id, mit: T[0], an2: [0, 0, 0.25], n2: [-1, 0] })
          );
          return [p, s];
        },
      }
    );
    schritt(
      W,
      'kies',
      1,
      S(
        'Grasnarbe abheben, Kies einfüllen',
        `Innerhalb des Kreises die Grasnarbe abstechen, gut 5 cm tief, und den Boden festtreten. Dann ${de((flaeche * 0.05 * 1.6 * 10) / 10, 1)} t Kies darauf verteilen und mit dem Rechen eben ziehen. Kies brennt nicht, und Regen versickert darin.`,
        'Kein Halm und keine Wurzel schaut mehr heraus. Was brennen kann, liegt außerhalb des Kreises.',
        'Den Kies auf den Rasen kippen. Das Gras wächst durch, und im Sommer kann es unter der Glut schwelen.',
        '',
        ['Spaten', 'Schubkarre', 'Rechen'],
        [`${de(flaeche * 0.05 * 1.6, 1)} t Kies 8–16`]
      ),
      3,
      (X, T) => {
        const H = K.haufen(W, W.platz.aushub, flaeche * 0.05),
          t = W.teil('kiesbett', 'Kiesbett', Ki, { mass: null, lager: 'schuett' }),
          a = r * 0.6;
        X.mal(
          K.griff(T[0], 'graben', [-a, a, 0], [-0.7, 0.7]),
          K.griff(T[1], 'graben', [a, a, 0], [0.7, 0.7]),
          K.griff(T[2], 'schaufeln', [W.platz.aushub[0] + 0.5, W.platz.aushub[1], 0.1], [1, 0], { teil: H.id })
        );
        X.mal(
          K.griff(T[0], 'schaufeln', [-a, 0, 0.04], [-1, 0], { teil: t.id, dauer: 7 }),
          K.griff(T[1], 'schaufeln', [a, 0, 0.04], [1, 0], { dauer: 7 })
        );
        X.mal(K.griff(T[2], 'abziehen', [0, a, 0.04], [0, 1]));
        return [H, t];
      },
      { minuten: 120, nimmt: W.weg('schnur') }
    );
    schritt(
      W,
      'steine',
      1,
      S(
        'Den Steinring legen',
        `${St.length} Feldsteine dicht an dicht in einen Ring von ${m(2 * ring)} setzen, die flache Seite nach unten. Jeden ein wenig in den Kies drehen, bis er von selbst sitzt.`,
        'Mit dem Fuß dagegen drücken: Kein Stein rollt weg.',
        'Steine aus dem Bach nehmen. In ihnen steckt Wasser, und in der Glut können sie zerspringen.',
        'Große Steine zu zweit und aus den Knien heben.',
        ['Handschuhe', 'Schubkarre'],
        [`${St.length} trockene Feldsteine`]
      ),
      2,
      (X, T) => {
        const L = einzeln(W, St, 'stein', 'Feldstein');
        K.serie(X, L, T, {
          art: 'setzen',
          fest: 'klopfen',
          n: t => mv(t),
          n2: t => [-mv(t)[1], mv(t)[0]],
          an: t => [mv(t), mv(t)],
          orte: t => [mv(t)],
        });
        return L;
      },
      { minuten: 60 }
    );
    if (Kl.length || Hs.length)
      schritt(
        W,
        'sitze',
        2,
        S(
          'Sitzklötze und Brennholz',
          `${Zahl(K.gruppen(Kl).length)} Stammabschnitte, 42 cm hoch, im Kreis aufstellen, ein guter Meter Abstand zum Feuer. ${Hs.length ? 'Das Brennholz liegt griffbereit, aber dort, wohin keine Funken fliegen.' : ''}`.trim(),
          'Hinsetzen und kippeln. Wackelt ein Klotz, etwas Kies darunter.',
          'Frisch gefälltes Holz verbrennen. Es qualmt nur, gute Scheite haben zwei Sommer unter Dach gelegen.',
          'Einen Stamm rollen, nicht tragen. Selbst ein kurzer Abschnitt wiegt so viel wie ein Sack Zement.',
          ['Akku-Kettensäge', WW, 'Handschuhe'],
          [`${K.gruppen(Kl).length} Stammabschnitte, 42 cm`, ...(Hs.length ? ['trockenes Brennholz'] : [])]
        ),
        2,
        (X, T) => {
          const L = [
            ...K.gruppen(Kl).map(([, p], i) =>
              W.teil('sitzklotz-' + (i + 1), 'Sitzklotz ' + (i + 1), p, { lager: 'holz' })
            ),
            ...(Hs.length ? [W.teil('holzstapel', 'Brennholz', Hs, { mass: null, lager: 'holz' })] : []),
          ];
          K.serie(X, L, T, {
            art: 'setzen',
            fest: 'klopfen',
            n: t => mv(t),
            an: t => [mv(t), mv(t)],
            orte: t => [mv(t)],
          });
          return L;
        },
        { minuten: 60 }
      );
    schritt(
      W,
      'feuer',
      2,
      S(
        'Das erste Feuer',
        `In der Mitte eine Schicht alte Asche oder Sand verteilen. ${Zahl(Sc.length)} Scheite wie ein Zelt gegeneinanderstellen, darunter Späne und Reisig. Unten auf der Windseite anzünden, dann zieht die Luft hinein.`,
        'Nach zehn Minuten brennt es hell und fast ohne Rauch. Die Funken bleiben im Ring.',
        'Mit Spiritus oder Benzin nachhelfen. Die Stichflamme ist schneller als jede Hand.',
        'Zwei volle Eimer Wasser stehen daneben. Erst gehen, wenn die Asche nass und kalt ist.',
        ['zwei Eimer Wasser', 'Schaufel', 'Handschuhe'],
        ['Reisig und Späne', `${Sc.length} trockene Scheite`]
      ),
      2,
      (X, T) => {
        const L = [
          W.teil('asche', 'Aschebett', As, { kg: 8, mass: null, lager: 'schuett' }),
          ...Sc.map(([, p], i) => W.teil('scheit-' + (i + 1), 'Scheit ' + (i + 1), p)),
          W.teil('glut', 'Feuer', Gl, { kg: 0.5, mass: null, lager: 'klein' }),
        ];
        L.forEach((t, i) =>
          X.mal(
            K.griff(T[i % 2], i ? 'legen' : 'schaufeln', [mv(t)[0], mv(t)[1], 0.2], i % 2 ? [0.6, 1] : [-0.6, 1], {
              teil: t.id,
              dauer: i ? 3 : 6,
              schnell: i > 1,
            })
          )
        );
        X.mal(T.map((w, i) => K.griff(w, 'schauen', [0, 0, 0.5], i ? [1, 0.6] : [-1, 0.6], { dauer: 5 })));
        return L;
      },
      { minuten: 30, nimmt: alles(W) }
    );
    W.annahme(
      'Fünf Meter Abstand sind eine Faustregel. Was wirklich gilt, vor allem nahe am Wald, regeln Land und Gemeinde: dort vorher fragen.'
    );
  };
  // ---------------------------------------------------------------- hot tub ----------------------------------------------------------------
  BAU.badezuber = W => {
    const { o, B } = W,
      R = rahmen(o),
      Fa = W.nimm('Fass'),
      Wa = W.nimm('Wasser'),
      Of = W.nimm('Ofen'),
      Wr = W.nimm('Wasserrohr'),
      Or = W.nimm('Ofenrohr'),
      Stu = W.nimm('Stufe'),
      liter = Math.round(((B.extra && B.extra.liter) || 1500) / 50) * 50,
      h = hv(Fa),
      dm = h[1] - h[0],
      c = K.mitte(h),
      last = Math.ceil((liter + 500) / 100) / 10;
    platz(
      W,
      R,
      S(
        'Den Grund tragfähig machen',
        `Mit ${liter} Litern Wasser und ein paar Leuten darin wiegt das Fass rund ${de(last, 1)} Tonnen. Deshalb 20 cm Boden ausheben, Schotter in zwei Lagen einfüllen, jede Lage verdichten und mit Splitt abziehen. Der Unterbau ist nicht gezeichnet.`,
        'Eine Latte mit Wasserwaage liegt in jeder Richtung gerade. Am Wasserrand sieht man später jeden Zentimeter.',
        'Das Fass auf den Rasen stellen. Es sinkt auf einer Seite ein, und dann hilft nur leer pumpen und von vorn beginnen.',
        'Vorher klären, ob unter dem Platz eine Leitung liegt.',
        ['Spaten', 'Handstampfer', 'Schubkarre', 'Latte 2 m', WW],
        [`${de(dm * dm * 0.2 * 1.8, 1)} t Schotter 0–32`, 'Splitt zum Abziehen']
      ),
      {
        saegen: false,
        haufen: dm * dm * 0.2,
        minuten: 240,
        mehr: (X, T) => {
          X.mal(
            K.griff(T[0], 'schaufeln', [c[0] - 0.4, c[1] + 0.3, 0], [-0.3, 1]),
            K.griff(T[1], 'stampfen', [c[0] + 0.4, c[1] + 0.3, 0], [0.3, 1]),
            K.griff(T[2], 'wasserwaage', [c[0], c[1] - 0.4, 0.02], [0, -1])
          );
          return [];
        },
      }
    );
    schritt(
      W,
      'fass',
      1,
      S(
        'Das Fass aufstellen',
        `Zu viert vom Anhänger rollen und auf der Kante an seinen Platz drehen, ${m(dm)} breit und leer rund 160 kg schwer. Dann die beiden Spannreifen handfest anziehen, nicht mehr: Das Holz quillt im Wasser und dichtet sich selbst.`,
        'Die Wasserwaage auf dem Rand steht in beiden Richtungen in der Mitte.',
        'Die Reifen vor dem ersten Füllen mit aller Kraft festziehen. Quillt dann das Holz, reißt eine Daube.',
        'Niemand greift unter das kippende Fass. Einer sagt an, die anderen heben.',
        ['Kanthölzer zum Rollen', 'Ringschlüssel', WW],
        ['1 Holzfass mit zwei Spannreifen']
      ),
      4,
      (X, T) => {
        const holz = Fa.filter(p => p.m !== 'stahl'),
          f = W.teil('fass', 'Badefass', holz, {
            kg: 160,
            mass: [dm * 100, dm * 100, (h[5] - h[4]) * 100].map(Math.round),
            lager: 'holz',
          }),
          s = W.teil(
            'reifen',
            'Zwei Spannreifen',
            Fa.filter(p => p.m === 'stahl'),
            { kg: 8, mass: null, lager: 'klein' }
          ),
          q = (a, z) => [c[0] + Math.cos(a) * (dm / 2), c[1] + Math.sin(a) * (dm / 2), z],
          n = a => [Math.cos(a), Math.sin(a)],
          paar = (art, x) => [
            K.griff(
              T[0],
              art,
              q(0.6, 0.6),
              n(0.6),
              Object.assign({ teil: f.id, mit: T[1], an2: q(2.5, 0.6), n2: n(2.5) }, x)
            ),
            K.griff(
              T[2],
              art,
              q(3.8, 0.6),
              n(3.8),
              Object.assign({ teil: f.id, mit: T[3], an2: q(5.6, 0.6), n2: n(5.6) }, x)
            ),
          ];
        X.mal(paar('holen', {}));
        X.mal(paar('tragen', { dauer: 6 }));
        X.mal(paar('setzen', { dauer: 6 }));
        X.mal(
          K.griff(T[0], 'schrauben', q(1.2, 0.25), n(1.2), { teil: s.id }),
          K.griff(T[1], 'schrauben', q(2.2, 0.82), n(2.2), {}),
          K.griff(T[2], 'wasserwaage', q(4.7, 1.04), n(4.7), {})
        );
        return [f, s];
      },
      { minuten: 90 }
    );
    schritt(
      W,
      'ofen',
      2,
      S(
        'Den Ofen anschließen',
        `Der Ofen steht neben dem Fass auf einer Platte und ist mit zwei Rohren verbunden. Unten fließt kaltes Wasser hinein, oben kommt es warm zurück, ganz ohne Pumpe. Die Verschraubungen mit Dichtungen von Hand ansetzen, dann mit der Zange nachziehen.`,
        'Das obere Rohr steigt vom Ofen zum Fass stetig an. Sonst bleibt eine Luftblase darin stehen, und das Wasser kreist nicht.',
        'Den Ofen dicht an die Holzwand rücken. Eine Handbreit Luft und ein Blech dazwischen halten die Hitze ab.',
        'Ein Gitter vor Ofen und Rohren schützt Kinder vor dem heißen Blech.',
        ['Rohrzange', WW, AS],
        ['1 Tauch- oder Außenofen', '2 Rohrstücke mit Dichtungen', 'Gehwegplatte']
      ),
      3,
      (X, T) => {
        const L = [
          W.teil('ofen', 'Ofen', Of, { kg: 70, mass: K.massVon(Of), lager: 'klein' }),
          ...einzeln(W, Wr, 'wasserrohr', 'Wasserrohr', { kg: 1.2, lager: 'klein' }),
        ];
        K.serie(X, L, T, {
          art: 'setzen',
          pruef: 'wasserwaage',
          n: [0.3, 1],
          n2: [0.3, -1],
          an: t => [mv(t), mv(t)],
          orte: t => [mv(t)],
        });
        return L;
      },
      { minuten: 90 }
    );
    schritt(
      W,
      'rauchrohr',
      2,
      S(
        'Das Rauchrohr aufsetzen',
        `Die Rohrstücke mit dem engen Ende nach unten ineinanderstecken, zusammen ${m(hv(Or)[5] - hv(Or)[4])}, dann läuft Kondenswasser im Rohr herab und nicht außen. Obenauf kommt die Haube gegen Regen und Funken.`,
        'Das Rohr steht senkrecht und endet deutlich über den Köpfen der Badenden.',
        'Das Rohr unter einen Ast führen. Heißer Rauch trocknet ihn aus, bis ein Funke genügt.',
        '',
        [AS, WW, 'Trittleiter'],
        [`${de(hv(Or)[5] - hv(Or)[4], 1)} m Rauchrohr mit Haube`]
      ),
      2,
      (X, T) => {
        const L = einzeln(W, Or, 'ofenrohr', 'Rauchrohr', { kg: 4, lager: 'klein' });
        K.serie(X, L, T, { art: 'setzen', pruef: 'wasserwaage', n: [1, 0.4] });
        return L;
      },
      { minuten: 30 }
    );
    if (Stu.length)
      schritt(
        W,
        'stufe',
        2,
        S(
          'Eine Treppe zum Einsteigen',
          `Zwei Stufen davor, ${cm(hv(Stu)[1] - hv(Stu)[0])} breit. Von der oberen sind es noch ${cm(h[5] - hv(Stu)[5])} bis zum Rand, da kommt jeder bequem hinüber.`,
          'Barfuß probieren: Nichts wippt, und nirgends steht eine Schraube heraus.',
          'Glatt gehobelte Bretter nehmen. Nass sind sie wie Eis, geriffelte oder sägeraue geben Halt.',
          'Einen festen Haltegriff daneben anbringen.',
          [AS, WW, 'Schleifklotz'],
          ['Terrassendielen und Kantholz', 'rund 40 Edelstahlschrauben 5 × 60']
        ),
        2,
        (X, T) =>
          bretter(
            X,
            T,
            einzeln(
              W,
              Stu.sort((a, b) => hv([a])[5] - hv([b])[5]),
              'stufe',
              'Stufe',
              { kg: 14 }
            ),
            () => [0, 1],
            { n2: [0.4, 1] }
          ),
        { minuten: 60 }
      );
    schritt(
      W,
      'wasser',
      2,
      S(
        'Füllen, dann erst heizen',
        `${liter} Liter einlaufen lassen, bis das obere Rohr eine Handbreit unter Wasser steht. Ein neues Fass tropft am Anfang aus allen Fugen, nach ein, zwei Tagen ist es dicht. Erst jetzt das erste Feuer machen.`,
        'Nach einer halben Stunde ist das obere Rohr warm und das untere noch kühl. Dann kreist das Wasser.',
        'Den Ofen ohne Wasser anheizen. Er glüht durch und ist in Minuten verdorben.',
        'Vor dem Einsteigen umrühren und die Temperatur messen, über 40 °C ist zu heiß. Danach den Deckel schließen: Kinder nie allein am Fass.',
        ['Schlauch', 'Badethermometer', 'Holzpaddel'],
        [`${liter} l Wasser`, 'trockenes Brennholz']
      ),
      2,
      (X, T) => {
        const t = W.teil('wasser', 'Wasser', Wa, { kg: liter, mass: null, lager: 'klein' }),
          f = [c[0], h[3], 1.05];
        X.mal(K.griff(T[0], 'giessen', f, [0, 1], { teil: t.id, dauer: 8 }));
        X.mal(K.griff(T[0], 'messen', f, [0, 1]), K.griff(T[1], 'schauen', [mv(Of)[0], hv(Of)[3], 0.4], [0.2, 1]));
        return [t];
      },
      { minuten: 120, warten: 24, nimmt: alles(W) }
    );
    W.annahme(`Leergewicht des Fasses 160 kg, des Ofens 70 kg. Maßgebend ist das Datenblatt des Herstellers.`);
  };
  // ---------------------------------------------------------------- a sitting place on gravel ----------------------------------------------------------------
  BAU.sitzplatz = W => {
    const { o } = W,
      R = rahmen(o),
      z = 0.15;
    platz(
      W,
      R,
      S(
        'Die Fläche abstecken',
        `Vier Pflöcke an die Ecken schlagen und eine Schnur herumspannen, ${de(o.w)} × ${m(o.d)}. Einmal mit Stühlen probieren, ob der Platz reicht: Hinter jedem Sitz braucht es noch einen Schritt.`,
        `Beide Diagonalen messen ${m(Math.hypot(o.w, o.d))}, dann ist die Fläche rechtwinklig.`,
        'Den Platz nur bei Mittagssonne aussuchen. Gesessen wird abends, also dorthin, wo das letzte Licht fällt.',
        '',
        ['Hammer', 'Schnur', BAND],
        ['4 Pflöcke', `${Math.ceil(2 * (o.w + o.d))} m Schnur`]
      ),
      {
        saegen: false,
        minuten: 30,
        mehr: (X, T) => {
          const P = [
              [R[0], R[3]],
              [R[1], R[3]],
              [R[1], R[2]],
              [R[0], R[2]],
            ].map(([x, y], i) =>
              W.teil(
                'pflock-' + (i + 1),
                'Pflock ' + (i + 1),
                [K.box('holz', x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, 0.22, 'z')],
                {
                  hilf: 'schnur',
                  kg: 0.4,
                }
              )
            ),
            s = W.teil(
              'schnur',
              'Schnur ringsum',
              [
                ['x', [0, R[3], z], o.w],
                ['x', [0, R[2], z], o.w],
                ['y', [R[0], 0, z], o.d],
                ['y', [R[1], 0, z], o.d],
              ].map(([ax, c, len]) => ({ t: 'pipe', m: 'bl_gelb', ax, c, len: K.r3(len), r: 0.004 })),
              { hilf: 'schnur', kg: 0.1, mass: null, lager: 'klein' }
            ),
            a = t => [mv(t)[0], mv(t)[1], 0.22];
          for (let i = 0; i < 4; i += 2)
            X.mal(
              K.griff(T[0], 'haemmern', a(P[i]), mv(P[i]), { teil: P[i].id, schnell: i > 0 }),
              K.griff(T[1], 'haemmern', a(P[i + 1]), mv(P[i + 1]), { teil: P[i + 1].id, schnell: i > 0 })
            );
          X.mal(
            K.griff(T[0], 'legen', [R[0], R[3], z], [-0.5, 1], {
              teil: s.id,
              mit: T[1],
              an2: [R[1], R[2], z],
              n2: [0.5, -1],
            })
          );
          return [...P, s];
        },
      }
    );
    K.kiesflaeche(W, W.nimm('Kiesbett'), 1, 'kies', { nimmt: W.weg('schnur') });
    K.tischUndBaenke(W, 2);
    schritt(
      W,
      'fertig',
      2,
      S(
        'Rand sichern, Holz pflegen',
        'Ringsum eine Kante aus Stahlband oder liegenden Klinkern setzen, damit der Kies nicht in den Rasen wandert (nicht gezeichnet). Lärche und Eiche dürfen grau werden. Wer die Farbe behalten will, ölt einmal im Jahr.',
        'Der Rasenmäher fährt mit einem Rad auf der Kante, ohne einen Stein zu erwischen.',
        'Die Kante höher setzen als den Rasen. Dann bleibt der Mäher hängen und jeder zweite Fuß auch.',
        '',
        ['Spaten', 'Gummihammer', 'Pinsel'],
        [`${Math.ceil(2 * (o.w + o.d))} m Randeinfassung`, 'Holzöl']
      ),
      2,
      (X, T) => {
        X.mal(
          K.griff(T[0], 'klopfen', [R[0] + 0.5, R[3], 0.03], [0, 1], { dauer: 6 }),
          K.griff(T[1], 'streichen', [0.4, 0.39, 0.77], [0, 1])
        );
        X.mal(T.map((w, i) => K.griff(w, 'schauen', [i ? 0.6 : -0.6, 0.4, 0.75], [0, 1], { dauer: 5 })));
      },
      { minuten: 60, nimmt: alles(W) }
    );
  };
  // ---------------------------------------------------------------- outdoor shower ----------------------------------------------------------------
  BAU.dusche = W => {
    const { o } = W,
      R = rahmen(o),
      P = W.nimm('Pfosten'),
      Bp = W.nimm('Brausepfosten'),
      La = W.nimm('Latte'),
      Br = W.nimm('Brause'),
      Sa = W.nimm('Wassersack'),
      Rh = W.nimm('Rostholz'),
      Rl = W.nimm('Rostlatte'),
      lh = La.filter(p => p.bg === 'h'),
      ll = La.filter(p => p.bg === 'l'),
      hp = hv(P)[5],
      fuge = lh.length > 1 ? (hv(lh)[5] - hv(lh)[4] - 0.08 * lh.length) / (lh.length - 1) : 0.03;
    platz(
      W,
      R,
      S(
        'Sonnigen Platz wählen, Holz sägen',
        `Die Dusche braucht ${de(o.w)} × ${m(o.d)}. In der Mitte eine Grube ausheben, so tief wie ein Spatenblatt, und mit grobem Schotter füllen: Dort versickert das Wasser (nicht gezeichnet). Danach Pfosten und Latten zuschneiden.`,
        'Einen Eimer Wasser in die Grube gießen. Nach einer Minute ist er verschwunden.',
        'Neben dem Gemüsebeet duschen. Seife hat dort nichts verloren, und das Beet wird zum Sumpf.',
        '',
        ['Spaten', BAND, SAEGE, 'zwei Böcke'],
        [
          `${P.length} Kanthölzer 9 × 9, ${m(hp)}`,
          ...(Bp.length ? [`1 Kantholz 9 × 9, ${m(hv(Bp)[5])}`] : []),
          `${Math.ceil(summe(La, 1) * 1.05)} m Latten 8 × 2,2`,
          '2 Schubkarren Schotter 16–32',
        ]
      ),
      { haufen: 0.12, minuten: 90 }
    );
    schritt(
      W,
      'pfosten',
      1,
      S(
        `${Zahl(P.length + Bp.length)} Pfosten setzen`,
        `${Zahl(P.length)} Pfosten von ${m(hp)} und den höheren für die Brause, ${m(hv(Bp.length ? Bp : P)[5])}, in Einschlaghülsen stellen. Die Hülsen sitzen 70 cm tief im Boden und sind nicht gezeichnet. Der hohe Pfosten steht hinten rechts.`,
        'Jeder Pfosten steht an zwei Seiten im Lot. An ihm hängen später zwanzig Liter Wasser.',
        HUELSE,
        '',
        ['Vorschlaghammer', 'Schlagklotz', WW, AS],
        [`${P.length + Bp.length} Einschlaghülsen 91 × 91`]
      ),
      2,
      (X, T) =>
        pfosten(X, T, [...einzeln(W, P, 'pfosten', 'Pfosten'), ...einzeln(W, Bp, 'brausepfosten', 'Brausepfosten')]),
      { minuten: 90, nimmt: W.weg('grube') }
    );
    schritt(
      W,
      'rueckwand',
      2,
      S(
        'Sichtschutz an der Rückwand',
        `Die unterste Latte ${cm(hv(lh)[4])} über dem Boden waagerecht anschrauben, darüber noch ${lh.length - 1} mit ${cm(fuge)} Luft. Ein Klotz als Lehre spart das Messen.`,
        'Nach jeder fünften Latte die Wasserwaage auflegen. Kleine Fehler lassen sich so unterwegs verteilen.',
        'Bis zum Boden schließen. Unten braucht das Holz Luft und die Dusche einen Abzug.',
        '',
        [AS, WW, 'Klotz als Lehre'],
        [`${lh.length * 4} Edelstahlschrauben 5 × 50`]
      ),
      2,
      (X, T) => bretter(X, T, einzeln(W, lh, 'latte-h', 'Latte Rückwand'), () => [0, -1]),
      { minuten: 45 }
    );
    if (ll.length)
      schritt(
        W,
        'seitenwand',
        2,
        S(
          'Sichtschutz an der linken Seite',
          `Hier beginnt jede Latte genau auf der Höhe ihrer Nachbarin an der Rückwand, wieder ${ll.length} Stück. So laufen die Linien um die Ecke herum. Rechts und vorn bleibt die Dusche offen.`,
          'In der Hocke in die Ecke schauen: Die Fugen treffen sich.',
          'Die Latten an der Ecke stumpf auf Pressung setzen. Nasses Holz dehnt sich, 3 mm Luft genügen.',
          '',
          [AS, WW],
          [`${ll.length * 4} Edelstahlschrauben 5 × 50`]
        ),
        2,
        (X, T) => bretter(X, T, einzeln(W, ll, 'latte-l', 'Latte links'), () => [-1, 0]),
        { minuten: 45 }
      );
    if (Rl.length)
      schritt(
        W,
        'rost',
        2,
        S(
          'Der Lattenrost',
          `Zwei Kanthölzer auf den Schotter legen, quer darauf ${Rl.length} Latten mit 1 cm Fuge. Von unten verschraubt, bleibt die Trittfläche glatt.`,
          'Barfuß darüberlaufen: kein Splitter, kein Wackeln.',
          'Den Rost fest mit den Pfosten verbinden. Einmal im Jahr gehört er hochgeklappt und darunter saubergemacht.',
          '',
          [AS, 'Schleifklotz', 'Abstandshalter 1 cm'],
          [`${de(summe(Rl, 1), 1)} m Lärchenlatten`, `${Rl.length * 4} Edelstahlschrauben 4 × 45`]
        ),
        2,
        (X, T) => {
          const L = [...einzeln(W, Rh, 'rostholz', 'Rostholz'), ...einzeln(W, Rl, 'rostlatte', 'Rostlatte')];
          K.serie(X, L, T, { n: t => (/holz/.test(t.id) ? aussen(t) : [0, 1]), n2: [0.6, 1] });
          return L;
        },
        { minuten: 60 }
      );
    schritt(
      W,
      'brause',
      3,
      S(
        'Brause und Wassersack',
        'Den Brausearm oben an den hohen Pfosten schrauben und den schwarzen Wassersack daneben an einen kräftigen Haken hängen. Nach ein paar Stunden Sonne ist das Wasser warm, ganz ohne Strom.',
        'Der Sack hängt höher als der Kopf, sonst läuft kein Wasser. Der Haken trägt das volle Gewicht.',
        'Das Wasser tagelang im warmen Sack stehen lassen. Keime mögen es genauso warm, also nach dem Duschen leeren.',
        'Vor dem Duschen mit der Hand prüfen. Im Hochsommer wird der Sack heiß.',
        [AS, 'Ringschlüssel', 'Trittleiter'],
        ['Brausearm mit Kopf', 'Solarsack 20 l', '1 Haken aus Edelstahl']
      ),
      2,
      (X, T) => {
        const L = [
          W.teil('brause', 'Brause', Br, { kg: 1.5, mass: null, lager: 'klein' }),
          ...(Sa.length ? [W.teil('wassersack', 'Wassersack', Sa, { kg: 20, lager: 'klein' })] : []),
        ];
        K.serie(X, L, T, { art: 'setzen', n: [-0.2, 1], an: t => [mv(t), mv(t)], orte: t => [mv(t)] });
        X.mal(T.map((w, i) => K.griff(w, 'schauen', [i ? 0.4 : -0.2, 0.3, 1.6], [0, 1], { dauer: 5 })));
        return L;
      },
      { minuten: 30, nimmt: alles(W) }
    );
    W.annahme('Einschlaghülsen und Sickergrube der Dusche sind nicht gezeichnet.');
  };
  // ---------------------------------------------------------------- water tank ----------------------------------------------------------------
  BAU.wassertank = W => {
    const { o, B } = W,
      R = rahmen(o),
      Kh = W.nimm('Kantholz'),
      Ta = W.nimm('Tank'),
      Ha = W.nimm('Hahn'),
      liter = (B.extra && B.extra.tank) || 1000,
      hk = hv(Kh)[5];
    platz(
      W,
      R,
      S(
        'Einen festen, ebenen Platz schaffen',
        `Voll wiegt der Tank rund ${kg(liter + 60)}, so viel wie ein kleines Auto. Auf ${de(o.w)} × ${m(o.d)} die Grasnarbe abheben, 10 cm Schotter einfüllen und feststampfen (nicht gezeichnet). Dann die Kanthölzer sägen.`,
        'Der Platz liegt nah am Fallrohr und höher als das Beet. Dann fließt das Wasser von allein durch den Schlauch.',
        'Den Tank auf weichen Boden stellen. Gefüllt sinkt er auf einer Seite ein, und voll bewegt ihn niemand mehr.',
        '',
        ['Spaten', 'Handstampfer', BAND, WW, SAEGE],
        [`${kg(o.w * o.d * 0.1 * 1800)} Schotter 0–32`, `${de(summe(Kh, 1), 1)} m Kantholz`]
      ),
      { haufen: o.w * o.d * 0.1, minuten: 90 }
    );
    schritt(
      W,
      'podest',
      1,
      S(
        'Das Podest legen',
        `Zuerst die unteren drei Hölzer flach auf den Schotter, obenauf die zwei querliegenden, zusammen ${cm(hk)} hoch. An jeder Kreuzung mit zwei langen Schrauben verbinden. So passt später die Gießkanne unter den Hahn.`,
        'Die Wasserwaage liegt längs, quer und über beide Diagonalen gerade. Was hier schief ist, steht später erst recht schief.',
        'Hohlblocksteine hochkant stapeln. Sie brechen ohne Vorwarnung, massives Holz oder Beton trägt sicher.',
        'Nicht höher bauen als nötig. Ein voller Tank, der kippt, erdrückt einen Menschen.',
        [WW, AS, 'Gummihammer'],
        [`${Kh.length} Kanthölzer`, '12 Holzbauschrauben 8 × 240'] // v25-praxis: two at each of the six crossings
      ),
      2,
      (X, T) => {
        const L = [
          ...einzeln(
            W,
            Kh.filter(p => p.bg === 'unten'),
            'unten',
            'Kantholz unten'
          ),
          ...einzeln(
            W,
            Kh.filter(p => p.bg === 'oben'),
            'oben',
            'Kantholz oben'
          ),
        ];
        K.serie(X, L, T, {
          art: 'legen',
          pruef: 'wasserwaage',
          n: t => (hv(t)[1] - hv(t)[0] > hv(t)[3] - hv(t)[2] ? aussen(t) : [0, 1]),
        });
        return L;
      },
      { minuten: 60, nimmt: W.weg('grube') }
    );
    schritt(
      W,
      'tank',
      2,
      S(
        'Den Tank aufsetzen',
        'Leer wiegt die Gitterbox rund 60 kg. Zu viert an den Ecken fassen, anheben und mittig auf das Podest stellen, den Auslauf nach vorn.',
        'Der Rahmen liegt auf allen Hölzern auf, nirgends schaut er über.',
        'Einen Tank nehmen, in dem Chemie war. Nur gebrauchte Lebensmittel-Tanks sind fürs Gießen in Ordnung, das Schild verrät es.',
        'Aus den Knien heben, auf Kommando und mit Handschuhen: Das Gitter hat scharfe Kanten.',
        ['Handschuhe', WW],
        [`1 IBC-Container ${liter} l, lebensmittelecht`]
      ),
      4,
      (X, T) => {
        const h = hv(Ta),
          t = W.teil('tank', 'Wassertank', Ta, {
            kg: 60,
            mass: [h[1] - h[0], h[3] - h[2], h[5] - h[4]].map(v => Math.round(v * 100)),
            lager: 'platten',
          }),
          q = (x, y) => [x < 0 ? h[0] : h[1], y < 0 ? h[2] + 0.15 : h[3] - 0.15, h[4] + 0.35],
          zu = art => [
            K.griff(T[0], art, q(-1, 1), [-1, 0], { teil: t.id, mit: T[1], an2: q(1, 1), n2: [1, 0] }),
            K.griff(T[2], art, q(-1, -1), [-1, 0], { teil: t.id, mit: T[3], an2: q(1, -1), n2: [1, 0] }),
          ];
        X.mal(zu('holen'));
        X.mal(zu('tragen'));
        X.mal(zu('setzen'));
        X.mal(K.griff(T[0], 'wasserwaage', [0, h[3], h[4] + 0.02], [0, 1]));
        return [t];
      },
      { minuten: 30 }
    );
    schritt(
      W,
      'hahn',
      2,
      S(
        'Hahn und Zulauf anschließen',
        'Den Hahn mit Gewinde und Dichtband auf den Auslauf schrauben. Oben führt ein Schlauch vom Fallrohr in den Deckel, mit einem Sieb gegen Laub. Der Überlauf geht zurück ins Fallrohr oder ins Beet.',
        'Zehn Liter einfüllen und eine Stunde warten: Unter dem Hahn bleibt es trocken.',
        'Den Tank in der Sonne stehen lassen, wie er ist. Licht macht das Wasser grün, eine dunkle Hülle oder Bretter ringsum helfen.',
        'Vor dem ersten Frost leeren und den Hahn offen lassen. Eis sprengt ihn sonst.',
        ['Rohrzange', 'Dichtband', 'Akkubohrer'],
        ['Auslaufhahn mit Übergang', 'Schlauch und Laubsieb']
      ),
      2,
      (X, T) => {
        const t = W.teil('hahn', 'Auslaufhahn', Ha, { kg: 0.6, mass: null, lager: 'klein' });
        X.mal(K.griff(T[0], 'setzen', mv(t), [0, 1], { teil: t.id }));
        X.mal(
          K.griff(T[0], 'schrauben', mv(t), [0, 1]),
          K.griff(T[1], 'schrauben', [0.4, hv(Ta)[3], hv(Ta)[5]], [0.4, 1])
        );
        X.mal(K.griff(T[1], 'giessen', [0.3, hv(Ta)[3], hv(Ta)[5]], [0.4, 1]));
        return [t];
      },
      { minuten: 45, nimmt: alles(W) }
    );
    W.annahme('Der Schotter unter dem Tank, Zulauf und Überlauf sind nicht gezeichnet.');
  };
  // ---------------------------------------------------------------- garden bench ----------------------------------------------------------------
  BAU.gartenbank = W => {
    const { o } = W,
      R = rahmen(o),
      Se = W.nimm('Seitenteil'),
      Si = W.nimm('Sitzlatte'),
      Le = W.nimm('Lehnenlatte'),
      hs = hv(Si)[5],
      l = hv(Si)[1] - hv(Si)[0];
    platz(
      W,
      R,
      S(
        'Alles auf einmal zuschneiden',
        `${Zahl(Si.length)} Sitzlatten und ${zahl(Le.length)} Lehnenlatten, je ${m(l)}, dazu das Kantholz für zwei Seitenteile. Gleiche Teile zusammenspannen und in einem Schnitt sägen, dann sind sie wirklich gleich.`,
        'Beide Seitenteile Stück für Stück übereinanderlegen: Jede Kante deckt sich.',
        'Fichte aus dem Baumarkt nehmen. Im Freien fault sie nach drei Wintern, Lärche, Eiche oder Robinie halten Jahrzehnte.',
        'Das Holz liegt fest auf zwei Böcken, niemand hält es frei in der Hand.',
        [BAND, SAEGE, 'Winkel', 'Schraubzwingen'],
        // (v25-praxis: two cross-sections – the arm rests are cut from the slats)
        [
          `${de(summe([...Si, ...Le, ...Se.filter(p => p.a[5] - p.a[4] < 0.03)], 1), 1)} m Latten 9 × 2,8`,
          `${de(
            summe(
              Se.filter(p => p.a[5] - p.a[4] >= 0.03),
              1
            ),
            1
          )} m Kantholz 6 × 6`,
        ]
      ),
      { minuten: 60 }
    );
    schritt(
      W,
      'seiten',
      1,
      S(
        'Zwei Seitenteile verschrauben',
        `Vorn das kurze Bein, hinten der hohe Pfosten für die Lehne, dazwischen das Querholz für den Sitz und obenauf die Armlehne. Jede Verbindung vorbohren und mit zwei Schrauben sichern.`,
        'Der Winkel passt in jede innere Ecke, und beide Seitenteile stehen von selbst.',
        'Mit nur einer Schraube verbinden. Darum dreht sich das Holz, und die Bank wackelt nach einem Sommer.',
        '',
        [AS, 'Bohrer 4 mm', 'Winkel', 'Schraubzwingen'],
        ['16 Edelstahlschrauben 6 × 100', 'wasserfester Leim']
      ),
      2,
      (X, T) => {
        const L = K.gruppen(Se).map(([g, p]) =>
          W.teil('seitenteil-' + g, 'Seitenteil ' + (g === 'l' ? 'links' : 'rechts'), p)
        );
        K.serie(X, L, T, {
          art: 'setzen',
          pruef: 'wasserwaage',
          n: t => [Math.sign(mv(t)[0]), 0],
          an: t => [mv(t), mv(t)],
          orte: t => [mv(t)],
        });
        return L;
      },
      { minuten: 90 }
    );
    schritt(
      W,
      'sitz',
      2,
      S(
        'Die Sitzfläche',
        `Zuerst die vordere und die hintere Latte auf beide Seitenteile schrauben, sie halten die Bank zusammen. Dann die übrigen mit 1 cm Fuge dazwischen. Der Sitz liegt ${cm(hs)} hoch.`,
        'Über Kreuz messen, bevor die mittleren Latten festsitzen. Jetzt lässt sich noch alles gerade rücken.',
        'Die Fugen weglassen. Regenwasser bleibt stehen, und die Hose auch nach Tagen noch nass.',
        '',
        [AS, BAND, 'Abstandshalter 1 cm'],
        [`${Si.length * 4} Edelstahlschrauben 5 × 50`]
      ),
      2,
      (X, T) => {
        const A = Si.sort((a, b) => mv([a])[1] - mv([b])[1]),
          L = [A[A.length - 1], A[0], ...A.slice(1, -1)].map((p, i) =>
            W.teil('sitzlatte-' + (i + 1), 'Sitzlatte ' + (i + 1), [p])
          );
        return bretter(X, T, L, () => [0, 1], { art: 'legen', pruef: 'messen' });
      },
      { minuten: 45 }
    );
    schritt(
      W,
      'lehne',
      2,
      S(
        'Die Lehne',
        `${Zahl(Le.length)} Latten von vorn an die hohen Pfosten schrauben, die unterste zuerst. Vor dem Festziehen einmal hinsetzen: Die Latte gehört dorthin, wo der Rücken sie haben will.`,
        'Mit dem ganzen Gewicht zurücklehnen. Nichts knarrt, nichts gibt nach.',
        'Die Latten hinten an die Pfosten schrauben. Dann tragen nur die Schrauben, und eines Tages reißen sie aus.',
        '',
        [AS, WW],
        [`${Le.length * 4} Edelstahlschrauben 5 × 50`]
      ),
      2,
      (X, T) =>
        bretter(
          X,
          T,
          einzeln(
            W,
            Le.sort((a, b) => hv([a])[4] - hv([b])[4]),
            'lehnenlatte',
            'Lehnenlatte'
          ),
          () => [0, 1]
        ),
      { minuten: 45 }
    );
    schritt(
      W,
      'pflege',
      2,
      S(
        'Schleifen, ölen, hinsetzen',
        'Alle Kanten mit dem Schleifklotz brechen, die Armlehnen besonders sorgfältig. Dann zweimal dünn mit Holzöl streichen und einen Tag trocknen lassen. Unter jedes Bein kommt ein flacher Stein, so steht kein Holz im Nassen.',
        'Mit der flachen Hand über alles streichen: kein Splitter, kein Schraubenkopf.',
        'Dick auftragen. Was nach einer Viertelstunde noch glänzt, abwischen, sonst klebt es bis zum Herbst.',
        'Ölgetränkte Lappen einzeln zum Trocknen ausbreiten. Zusammengeknüllt können sie sich von selbst entzünden.',
        ['Schleifklotz', 'Pinsel', 'Lappen'],
        ['Holzöl für außen', '4 flache Steine']
      ),
      2,
      (X, T) => {
        X.mal(
          K.griff(T[0], 'streichen', [-0.4, 0.29, hs], [0, 1]),
          K.griff(T[1], 'streichen', [0.8, 0.1, 0.62], [1, 0.2])
        );
        X.mal(T.map((w, i) => K.griff(w, 'schauen', [i ? 0.4 : -0.4, 0.29, hs], [0, 1], { dauer: 5 })));
      },
      { minuten: 60, warten: 24, nimmt: alles(W) }
    );
  };
  // ---------------------------------------------------------------- swing ----------------------------------------------------------------
  BAU.schaukel = W => {
    const { o } = W,
      R = rahmen(o),
      Ss = W.nimm('Schrägstütze'),
      Qr = W.nimm('Querriegel'),
      Ba = W.nimm('Balken'),
      Si = W.nimm('Schaukelsitz'),
      h = hv(Ss)[5],
      lb = hv(Ba)[1] - hv(Ba)[0],
      sitze = K.gruppen(Si),
      sein = k => (k === 'l' ? 'links' : 'rechts'),
      sx = k => (k === 'l' ? -1 : 1),
      x0 = k => mv(Qr.filter(p => p.bg === k))[0],
      // the frame lies outside its place, its feet at the line where they will stand
      L0 = k => ({ um: [K.r3(x0(k)), 0, 0.045], achse: [0, 1, 0], grad: 90 * sx(k) }),
      bock = k => [
        ...einzeln(
          W,
          Ss.filter(p => p.bg === k),
          'stuetze-' + k,
          'Schrägstütze ' + sein(k)
        ),
        W.teil(
          'riegel-' + k,
          'Querriegel ' + sein(k),
          Qr.filter(p => p.bg === k)
        ),
      ],
      strebe = k => {
        const x = x0(k),
          s = sx(k);
        return W.teil(
          'strebe-' + k,
          'Stütze am Bock ' + sein(k),
          [
            K.stab([x + s * 1.0, 0.1, 0.04], [x + s * 0.045, 0.1, 1.115]),
            K.box('holz', x + s * 1.0 - 0.025, x + s * 1.0 + 0.025, 0.115, 0.165, 0, 0.3, 'z'),
          ],
          { hilf: 'strebe', kg: 4, mass: null, lager: 'holz' }
        );
      };
    platz(
      W,
      R,
      S(
        'Freien Platz suchen, Holz sägen',
        `Die Schaukel braucht ${de(o.w)} × ${m(o.d)} zum Stehen und davor und dahinter je gut zwei Meter, in denen nichts steht: kein Zaun, kein Baum, kein Tisch. Der Boden darunter ist Rasen oder Rindenmulch. Dann alle Hölzer auf einmal zuschneiden.`,
        'Beide Arme ausstrecken und die Schwungbahn ablaufen. Nirgends stößt eine Hand an.',
        'Auf Platten oder Beton bauen. Wer fällt, fällt auf das, was darunter liegt.',
        '',
        [BAND, SAEGE, 'Schmiege', 'zwei Böcke'],
        [
          `4 Kanthölzer 9 × 9, ${m(K.enden(Ss[0]).l)}`,
          `2 Kanthölzer 6 × 9, ${m(K.enden(Qr[0]).l)}`,
          `1 Balken 12 × 9, ${m(lb)}`,
        ]
      ),
      { minuten: 90 }
    );
    ['l', 'r'].forEach((k, i) => {
      const lage = L0(k),
        B0 = bock(k),
        alle = Object.assign({ teile: B0.map(t => t.id) }, lage),
        lieg = p => K.dreh(p, lage);
      schritt(
        W,
        'bock-' + k,
        1,
        i
          ? S(
              'Der zweite Bock',
              'Seine Hölzer sind schon nach dem ersten gesägt und gebohrt. Rechts am Boden auslegen, die Bolzen durchstecken und anziehen, das geht jetzt in der halben Zeit.',
              'Beide Böcke sind gleich hoch und gleich breit. Drei Maße genügen: Spitze, Riegel, Fußabstand.',
              'Den Riegel bei diesem Bock auf die andere Seite setzen, ohne nachzudenken. Beide Riegel schauen nach außen, sonst stößt man beim Schwingen daran.',
              '',
              [BAND, 'Akkubohrer', 'Ringschlüssel'],
              ['4 Schlossschrauben M10 × 160 mit Scheiben']
            )
          : S(
              'Der erste Bock, am Boden gebaut',
              `Zwei Stützen flach auslegen, oben zusammenführen, unten ${m(hv(Ss)[3] - hv(Ss)[2])} auseinander. In ${m(hv(Qr)[4])} Höhe den Querriegel darüber, bohren und mit Schlossschrauben verbinden. Er macht aus den zwei Beinen ein A, das nicht aufspreizen kann. Bevor der Bock steht, die Hölzer des zweiten darauflegen und genauso anreißen und bohren.`,
              'Von der Spitze zu beiden Füßen ist es genau gleich weit.',
              'Nur mit Holzschrauben verbinden. Eine Schaukel rüttelt jeden Tag, durchgehende Bolzen lockern sich nicht.',
              '',
              ['Akkubohrer 10 mm', 'Ringschlüssel', BAND, 'Schraubzwingen'],
              ['4 Schlossschrauben M10 × 160 mit Scheiben']
            ),
        2,
        (X, T) => {
          K.serie(X, B0, T, {
            fest: 'schrauben',
            // beside the legs, and inside the A at the rail
            n: t => (/riegel/.test(t.id) ? [-sx(k), 0] : [0, Math.sign(mv(t)[1]) || 1]),
            n2: t => (/riegel/.test(t.id) ? [-sx(k), 0] : [0, Math.sign(mv(t)[1]) || 1]),
            an: t => K.halt(t).map(lieg),
            orte: t => K.stoss(t).map(lieg),
          });
          X.mal(
            K.griff(T[0], 'messen', lieg([x0(k), hv(Ss)[3], 0.05]), [0, 1], {
              mit: T[1],
              an2: lieg([x0(k), hv(Ss)[2], 0.05]),
              n2: [0, -1],
            })
          );
          return B0;
        },
        { minuten: 60, liegt: alle, hin: [sx(k), 0] }
      );
      schritt(
        W,
        'aufrichten-' + k,
        1,
        i
          ? S(
              'Aufrichten und den Balken auflegen',
              `Den zweiten Bock hochstellen und halten. Zwei Leute heben den Balken von ${m(lb)} auf beide Spitzen, zwei schrauben ihn mit Bolzen fest. Erst dann kommt die Stütze am ersten Bock weg.`,
              'Der Balken ist waagerecht und schaut an beiden Seiten gleich weit heraus.',
              'Einen Balken mit großem Ast in der Mitte nehmen. Genau dort bricht er zuerst.',
              'Auf zwei Trittleitern stehen, die jemand hält. Unter dem Balken steht niemand.',
              ['zwei Trittleitern', 'Akkubohrer 10 mm', 'Ringschlüssel', WW],
              ['4 Schlossschrauben M10 × 200 mit Scheiben']
            )
          : S(
              'Aufrichten und abstützen',
              'Zu zweit an den Füßen gegenhalten und den Bock hochdrücken. Allein steht er nicht: Eine Latte schräg an den Querriegel schrauben und unten an einen Pflock, bis der Balken ihn hält.',
              'Die Wasserwaage zeigt am Querriegel gerade, und die Spitze steht genau über der Mitte.',
              'Den Bock nur anlehnen. Beim nächsten Handgriff kippt er.',
              'Einer hält, bis die Latte fest ist.',
              ['Hammer', AS, WW],
              ['1 Latte, 1,5 m', '1 Pflock']
            ),
        i ? 4 : 3,
        (X, T) => {
          const f = hv(Ss),
            a = (y, z) => [x0(k), y, z],
            n = [sx(k), 0];
          X.mal(
            K.griff(T[0], 'halten', a(0.45, 1.2), n, {
              teil: B0[2].id,
              dauer: 6,
              mit: T[1],
              an2: a(-0.45, 1.2),
              n2: n,
            }),
            K.griff(T[2], 'halten', a(f[3] - 0.1, 0.15), [0, 1], { dauer: 6 })
          );
          if (!i) {
            const st = strebe(k);
            X.mal(
              K.griff(T[2], 'setzen', mv([st.p[0]]), [0.2, 1], { teil: st.id }),
              K.griff(T[0], 'halten', a(0.45, 1.2), [-n[0], 0]),
              K.griff(T[1], 'halten', a(-0.45, 1.2), [-n[0], 0])
            );
            X.mal(
              K.griff(T[2], 'haemmern', [x0(k) + sx(k), 0.14, 0.3], [0, 1]),
              K.griff(T[0], 'schrauben', a(0.1, 1.115), [-n[0], 0])
            );
            return [st];
          }
          const b = W.teil('balken', 'Balken', Ba),
            q = K.stoss(b);
          X.mal(
            K.griff(T[0], 'setzen', q[0], [0, 1], { teil: b.id, mit: T[1], an2: q[1], n2: [0, 1], dauer: 6 }),
            K.griff(T[2], 'halten', a(0.45, 1.2), n, { dauer: 6 })
          );
          X.mal(
            K.griff(T[0], 'schrauben', q[0], [0, 1]),
            K.griff(T[1], 'schrauben', q[1], [0, 1]),
            K.griff(T[3], 'wasserwaage', [0, 0.06, hv(b)[4]], [0, 1])
          );
          return [b];
        },
        { minuten: i ? 60 : 30, richtet: alle, nimmt: i ? W.weg('strebe') : [] }
      );
    });
    schritt(
      W,
      'anker',
      1,
      S(
        'Die vier Füße verankern',
        'An jedem Fuß einen Erdanker so lang wie ein Unterarm eindrehen und mit dem Holz verschrauben. Beim Schwingen hebt sich sonst abwechselnd ein Fuß. Die Anker sind nicht gezeichnet.',
        'Zwei Erwachsene ziehen oben am Balken hin und her: Kein Fuß bewegt sich.',
        'Darauf vertrauen, dass das Gewicht genügt. Bei einem kräftigen Schwung zieht die Schaukel stärker, als sie wiegt.',
        'Vor dem ersten Schaukeln immer selbst probieren, mit dem schwersten Erwachsenen.',
        ['Eisenstange zum Drehen', AS, 'Ringschlüssel'],
        ['4 Erdanker mit Lasche', '8 Schlüsselschrauben 8 × 60']
      ),
      2,
      (X, T) => {
        const F = [
          [x0('l'), 1],
          [x0('r'), 1],
          [x0('l'), -1],
          [x0('r'), -1],
        ].map(([x, s]) => ({ p: [x, s * (hv(Ss)[3] - 0.08), 0.06], n: [0, s] }));
        for (let i = 0; i < 4; i += 2)
          X.mal(
            K.griff(T[0], 'bohren', F[i].p, F[i].n, { dauer: i ? 4 : 6, schnell: i > 0 }),
            K.griff(T[1], 'schrauben', F[i + 1].p, F[i + 1].n, { dauer: i ? 4 : 6, schnell: i > 0 })
          );
      },
      { minuten: 60 }
    );
    schritt(
      W,
      'sitze',
      2,
      S(
        `${sitze.length > 1 ? Zahl(sitze.length) + ' Schaukelsitze' : 'Den Schaukelsitz'} aufhängen`,
        `Für jedes Seil ein Loch senkrecht durch den Balken bohren und einen Schaukelhaken mit Kugellager durchstecken, oben mit Scheibe und zwei Muttern gekontert. Der Sitz hängt ${cm(hv(sitze[0][1])[4])} über dem Boden.`,
        'Beide Seile sind gleich lang, der Sitz hängt waagerecht. Beim Schwingen quietscht und reibt nichts.',
        'Das Seil einfach um den Balken knoten. Es scheuert sich in wenigen Wochen durch.',
        'Haken und Seile jedes Frühjahr ansehen. Ist ein Seil ausgefranst, wird es sofort ersetzt.',
        ['Akkubohrer 12 mm', 'zwei Ringschlüssel', 'Trittleiter', BAND],
        [`${sitze.length * 2} Schaukelhaken M12`, `${sitze.length} Sitze mit Seil`]
      ),
      2,
      (X, T) => {
        const L = sitze.map(([, p], i) =>
          W.teil('schaukelsitz-' + (i + 1), 'Schaukelsitz ' + (i + 1), p, { kg: 3, mass: null, lager: 'klein' })
        );
        L.forEach((t, i) => {
          const x = mv(t)[0],
            z = hv(Ba)[4];
          X.mal(
            K.griff(T[0], 'bohren', [x - 0.21, 0.06, z], [0, 1], { schnell: i > 0 }),
            K.griff(T[1], 'halten', [x, 0.08, 0.5], [0, 1], { teil: t.id, schnell: i > 0 })
          );
          X.mal(K.griff(T[0], 'schrauben', [x + 0.21, 0.06, z], [0, 1], { schnell: i > 0 }));
        });
        X.mal(T.map((w, i) => K.griff(w, 'schauen', [i ? 0.6 : -0.6, 0.3, 1.2], [0, 1], { dauer: 5 })));
        return L;
      },
      { minuten: 60, nimmt: alles(W) }
    );
    void h;
    W.annahme('Die Erdanker der Schaukel sind nicht gezeichnet. Querschnitte wie im Modell, ohne Statik.');
  };
  // ---------------------------------------------------------------- sand pit ----------------------------------------------------------------
  BAU.sandkasten = W => {
    const { o } = W,
      R = rahmen(o),
      Bo = W.nimm('Bohle'),
      Sb = W.nimm('Sitzbrett'),
      Sa = W.nimm('Sand'),
      Sp = W.nimm('Spielzeug'),
      h = hv(Bo)[5],
      box = Sa.filter(p => p.t === 'box'),
      berg = Sa.filter(p => p.t !== 'box'),
      v = summe(box) * 1.05,
      NAME = { h: 'hinten', v: 'vorn', l: 'links', r: 'rechts' };
    platz(
      W,
      R,
      S(
        'Halbschatten suchen, Grund vorbereiten',
        `Der Sandkasten misst ${de(o.w)} × ${m(o.d)} und steht dort, wo mittags Schatten ist und man ihn vom Haus aus sieht. Die Grasnarbe abstechen, den Boden lockern und ein Vlies auslegen. Es lässt den Regen durch und hält Unkraut zurück (nicht gezeichnet).`,
        'Regenwasser verschwindet im Boden. Steht nach einem Guss eine Pfütze, 10 cm Kies unter das Vlies geben.',
        'Eine Teichfolie auslegen. Dann wird aus dem Sandkasten beim ersten Gewitter ein Sumpf.',
        '',
        ['Spaten', 'Grabegabel', BAND, SAEGE],
        [`${Math.ceil(2 * 2 * (o.w + o.d))} m Bohlen 4 × ${de(h * 50, 0)} cm`, `${de(o.w * o.d * 1.1, 1)} m² Vlies`]
      ),
      { haufen: o.w * o.d * 0.06, minuten: 90 }
    );
    schritt(
      W,
      'rahmen',
      1,
      S(
        'Den Kasten verschrauben',
        `Je Seite zwei Bohlen übereinander, an den Ecken mit vier Schrauben verbunden, zusammen ${cm(h)} hoch. Zuerst die untere Reihe ringsum, dann die obere mit versetzten Ecken.`,
        `Beide Diagonalen messen ${m(Math.hypot(o.w, o.d))}. Danach die Ecken noch einmal nachziehen.`,
        'Druckimprägnierte Bohlen oder alte Bahnschwellen nehmen. Kinder haben die Hände im Mund, Lärche und Robinie kommen ohne Gift aus.',
        '',
        [AS, WW, BAND],
        ['32 Edelstahlschrauben 6 × 120']
      ),
      2,
      (X, T) => {
        const L = [];
        for (const i of [0, 1])
          for (const k of ['h', 'v', 'l', 'r']) {
            const p = K.bahnen(
              Bo.filter(q => q.bg === k),
              'z',
              [h / 2]
            )[i];
            if (p) L.push(W.teil(`bohle-${k}-${i + 1}`, `Bohle ${NAME[k]} ${i ? 'oben' : 'unten'}`, p));
          }
        bretter(X, T, L);
        X.mal(K.griff(T[0], 'messen', [R[0], R[3], h], [-0.5, 1], { mit: T[1], an2: [R[1], R[2], h], n2: [0.5, -1] }));
        return L;
      },
      { minuten: 60 }
    );
    schritt(
      W,
      'sitzbretter',
      1,
      S(
        'Sitzbretter ringsum',
        `Vier Bretter, 14 cm breit, flach auf den Kasten schrauben. Sie sind Bank, Backtheke und Autobahn zugleich. Die Ecken abrunden und die Schraubenköpfe versenken.`,
        'Mit einem alten Strumpf über das Holz streichen. Bleibt er nirgends hängen, gibt es auch keine Splitter in der Hand.',
        'Die scharfen Ecken stehen lassen. In Kniehöhe tut das sehr weh.',
        '',
        [AS, 'Schleifpapier 80 und 120', 'Senker', 'Stichsäge'],
        [`${de(summe(Sb, 1), 1)} m Brett 14 × 3`, '24 Edelstahlschrauben 5 × 60']
      ),
      2,
      (X, T) => {
        const L = bretter(X, T, einzeln(W, Sb, 'sitzbrett', 'Sitzbrett'));
        X.mal(K.griff(T[0], 'streichen', [R[0] + 0.3, R[3], h + 0.03], [0, 1]));
        return L;
      },
      { minuten: 60 }
    );
    schritt(
      W,
      'sand',
      2,
      S(
        'Sand einfüllen',
        `${m3(v)} gewaschenen Spielsand, das sind rund ${de(v * 1.6, 1)} t. Ihn in zwei Lagen einfüllen und jede kräftig angießen, dann setzt er sich. In die Mitte kommt gleich der erste Berg.`,
        'Eine Handvoll nasser Sand hält als Kugel zusammen. Nur dann taugt er für Burgen.',
        'Bausand oder Estrichkies nehmen. Er färbt ab oder ist scharfkantig, auf dem Sack muss Spielsand stehen.',
        '',
        ['Schaufel', 'Schubkarre', 'Gießkanne'],
        [`${de(v * 1.6, 1)} t gewaschener Spielsand`]
      ),
      2,
      (X, T) => {
        const L = [
          ...lagen(W, box, 2, 'sand', 'Sand'),
          ...einzeln(W, berg, 'berg', 'Sandberg', { kg: 90, mass: null, lager: 'schuett' }),
        ];
        return schuetten(X, T, L, hv(box));
      },
      { minuten: 90, nimmt: W.weg('grube') }
    );
    schritt(
      W,
      'fertig',
      2,
      S(
        'Eimer hinein und abdecken',
        'Eimer und Schaufel hineinstellen und die Kinder rufen. Für die Nacht gehört eine Plane oder ein Holzdeckel darüber, sonst halten Katzen den Kasten für ihre Toilette. Die Böcke wegräumen.',
        'Die Abdeckung liegt in der Mitte etwas höher, dann läuft der Regen ab.',
        'Den Sand jahrelang liegen lassen. Jedes Frühjahr durchharken und nach zwei, drei Jahren tauschen.',
        'Kleine Kinder nie allein neben Wasser spielen lassen, auch nicht neben einer vollen Regentonne.',
        ['Rechen', 'Plane oder Deckel'],
        ['Eimer und Schaufel']
      ),
      2,
      (X, T) => {
        const L = einzeln(W, Sp, 'spielzeug', 'Spielzeug', { kg: 0.3, mass: null, lager: 'klein' });
        L.forEach((t, i) => X.mal(K.griff(T[i % 2], 'setzen', mv(t), [0.3, 1], { teil: t.id })));
        X.mal(T.map((w, i) => K.griff(w, 'schauen', [i ? 0.4 : -0.4, R[3], 0.3], [0, 1], { dauer: 5 })));
        return L;
      },
      { minuten: 20, nimmt: alles(W) }
    );
  };
  // ---------------------------------------------------------------- rose arch ----------------------------------------------------------------
  BAU.rosenbogen = W => {
    const { o } = W,
      R = rahmen(o),
      P = W.nimm('Pfosten'),
      Bg = W.nimm('Bogen'),
      Sp = W.nimm('Sprosse'),
      Ro = W.nimm('Rose'),
      hp = hv(P)[5],
      seite = Sp.filter(p => p.bg === 'seite').sort((a, b) => hv([a])[4] - hv([b])[4]),
      oben = Sp.filter(p => p.bg !== 'seite'),
      licht = hv(P)[1] - hv(P)[0] - 0.08,
      an = t => [mv(t), mv(t)];
    platz(
      W,
      R,
      S(
        'Platz über dem Weg, Holz sägen',
        `Der Bogen steht quer über dem Weg, innen ${m(licht)} breit. Vier Pfosten von ${m(hp)} und die Sprossen sägen. Die beiden Bögen aus breiten Brettern anreißen und mit der Stichsäge aussägen, der zweite nach dem ersten.`,
        'Mit der Schubkarre einmal hindurchfahren, bevor etwas fest ist.',
        'Zu schmal planen. Rosen wachsen eine Armlänge nach innen, und sie haben Dornen.',
        '',
        [BAND, 'Stichsäge', SAEGE, 'zwei Böcke'],
        [
          `${P.length} Pfosten 4 × 4, ${m(hp)}`,
          '2 Bögen aus Brett, 4 cm dick',
          `${Sp.length} Sprossen, ${cm(hv([Sp[0]])[3] - hv([Sp[0]])[2])}`,
        ]
      ),
      { minuten: 120 }
    );
    schritt(
      W,
      'pfosten',
      1,
      S(
        'Vier Pfosten setzen',
        `An jede Ecke eine Einschlaghülse, 50 cm tief (nicht gezeichnet), und den Pfosten hineinstellen. Bewachsen fängt der Bogen Wind wie ein Segel, deshalb nie nur in die lockere Erde stecken.`,
        'Alle vier Pfosten stehen im Lot, und oben ist der Abstand derselbe wie unten.',
        HUELSE,
        '',
        ['Vorschlaghammer', 'Schlagklotz', WW, BAND],
        ['4 Einschlaghülsen']
      ),
      2,
      (X, T) => pfosten(X, T, einzeln(W, P, 'pfosten', 'Pfosten')),
      { minuten: 75 }
    );
    schritt(
      W,
      'sprossen',
      1,
      S(
        'Die Sprossen an beiden Seiten',
        `Links und rechts je ${zahl(seite.length / 2)} Sprossen zwischen die Pfosten schrauben, die unterste ${cm(hv(seite)[4])} über dem Boden. Sie machen aus je zwei Pfosten eine Leiter, und an ihnen hält sich die Rose fest.`,
        'Gegenüberliegende Sprossen sitzen auf gleicher Höhe.',
        'Ohne Vorbohren schrauben. In dünnen Leisten reißt das Holz sofort.',
        '',
        [AS, 'Bohrer 3 mm', WW],
        [`${seite.length * 2} Edelstahlschrauben 4 × 60`]
      ),
      2,
      (X, T) => bretter(X, T, einzeln(W, seite, 'sprosse', 'Sprosse'), t => [Math.sign(mv(t)[0]), 0], { an }),
      { minuten: 45 }
    );
    schritt(
      W,
      'boegen',
      1,
      S(
        'Die beiden Bögen aufsetzen',
        `Den hinteren Bogen zu zweit auf die Pfosten heben und mit je zwei Schrauben von oben befestigen, dann den vorderen. Jetzt sind beide Leitern zu einem Tor verbunden, ${m(hv(Bg)[5])} hoch.`,
        'Von vorn gesehen deckt der eine Bogen den anderen.',
        'Die Bögen biegen, statt sie auszusägen. Im Regen strecken sie sich wieder und drücken die Pfosten auseinander.',
        'Auf einer Leiter stehen, die jemand hält.',
        [AS, 'Trittleiter', 'Schraubzwingen'],
        ['8 Edelstahlschrauben 5 × 80']
      ),
      2,
      (X, T) => {
        const L = einzeln(W, Bg, 'bogen', 'Bogen');
        K.serie(X, L, T, {
          art: 'setzen',
          n: t => [0, Math.sign(mv(t)[1])],
          an: t => [
            [hv(t)[0] + 0.05, mv(t)[1], hv(t)[4] + 0.1],
            [hv(t)[1] - 0.05, mv(t)[1], hv(t)[4] + 0.1],
          ],
          orte: t => [
            [hv(t)[0] + 0.02, mv(t)[1], hv(t)[4]],
            [hv(t)[1] - 0.02, mv(t)[1], hv(t)[4]],
          ],
          n2: t => [0, Math.sign(mv(t)[1])],
        });
        return L;
      },
      { minuten: 45 }
    );
    schritt(
      W,
      'oben',
      1,
      S(
        'Die Sprossen über dem Bogen',
        `${Zahl(oben.length)} Sprossen quer über beide Bögen schrauben, gleichmäßig verteilt. Von unten nach oben arbeiten, links und rechts im Wechsel. Danach steht alles steif.`,
        'Am Bogen rütteln: Alles bewegt sich zusammen, nichts einzeln.',
        'Zu wenige nehmen. Junge Triebe brauchen alle Handbreit etwas zum Festbinden.',
        '',
        [AS, 'Trittleiter', 'Bohrer 3 mm'],
        [`${oben.length * 2} Edelstahlschrauben 4 × 60`]
      ),
      2,
      (X, T) =>
        bretter(
          X,
          T,
          oben
            .sort((a, b) => hv([a])[4] - hv([b])[4])
            .map((p, i) => W.teil('sprosse-oben-' + (i + 1), 'Sprosse oben ' + (i + 1), [p])),
          t => [Math.sign(mv(t)[0]) * 0.4, 1],
          { an, n2: [0, 1] }
        ),
      { minuten: 30 }
    );
    schritt(
      W,
      'rosen',
      2,
      S(
        'Die Kletterrosen pflanzen',
        'An jede Seite eine Rose, eine Handbreit neben den Fuß und leicht zum Bogen geneigt. Das Loch ist doppelt so groß wie der Ballen, die Veredelung sitzt drei Finger unter der Erde. Mit einer ganzen Kanne angießen.',
        'Die Triebe locker anbinden und möglichst flach führen. Waagerechte Zweige blühen auf ganzer Länge.',
        'Die Triebe senkrecht hochziehen. Dann blüht die Rose nur ganz oben, wo sie keiner sieht.',
        'Lederhandschuhe tragen.',
        ['Spaten', 'Gießkanne', 'Lederhandschuhe'],
        ['2 Kletterrosen', 'Kompost', 'weiche Bindeschnur']
      ),
      2,
      (X, T) => {
        const L = K.gruppen(Ro).map(([k, p]) =>
            W.teil('rose-' + k, 'Kletterrose ' + (k === 'l' ? 'links' : 'rechts'), p, {
              kg: 3,
              mass: null,
              lager: 'klein',
            })
          ),
          a = t => [mv(t)[0] < 0 ? R[0] + 0.05 : R[1] - 0.05, 0, 0.05],
          n = t => [Math.sign(mv(t)[0]), 0.3];
        X.mal(L.map((t, i) => K.griff(T[i], 'graben', a(t), n(t))));
        X.mal(L.map((t, i) => K.griff(T[i], 'setzen', a(t), n(t), { teil: t.id })));
        X.mal(L.map((t, i) => K.griff(T[i], 'giessen', a(t), n(t))));
        return L;
      },
      { minuten: 45, nimmt: alles(W) }
    );
    W.annahme(
      'Die Rosen sind so gezeichnet, wie sie nach drei bis vier Jahren aussehen. Die Einschlaghülsen sind nicht gezeichnet.'
    );
  };
  // ---------------------------------------------------------------- cold frame ----------------------------------------------------------------
  BAU.fruehbeet = W => {
    const { o } = W,
      R = rahmen(o),
      Kb = W.nimm('Kastenbrett'),
      De = W.nimm('Deckfenster'),
      Er = W.nimm('Erde'),
      Pf = W.nimm('Pflanze'),
      fen = K.gruppen(De),
      hi = hv(Kb)[5],
      vo = hv(Kb.filter(p => p.t === 'box' && mv([p])[1] > 0))[5];
    platz(
      W,
      R,
      S(
        'Den sonnigsten Platz, Bretter sägen',
        `Das Frühbeet misst ${de(o.w)} × ${m(o.d)}, die niedrige Seite zeigt nach Süden. Die Rückwand wird ${cm(hi)} hoch, die Vorderwand ${cm(vo)}. Beide Seitenbretter von hinten nach vorn schräg sägen, das zweite nach dem ersten.`,
        'An einem Februartag um elf Uhr nachsehen: Wo dann die Sonne liegt, ist der richtige Platz.',
        'Das Frühbeet in den Schatten der Hecke stellen. Im März steht die Sonne tief, und die Hecke nimmt alles weg.',
        '',
        [BAND, SAEGE, 'Winkel', 'zwei Böcke'],
        [`${de(2 * (o.w + o.d), 1)} m Bretter, 3 cm dick`]
      ),
      { minuten: 60 }
    );
    schritt(
      W,
      'kasten',
      1,
      S(
        'Den Kasten zusammenschrauben',
        'Vorder- und Rückwand an die beiden schrägen Seiten schrauben und den Kasten auf den gelockerten Boden setzen, ein paar Zentimeter eingelassen. In die Ecken innen je ein Stück Kantholz, dann halten die Schrauben besser (nicht gezeichnet).',
        `Beide Diagonalen messen ${m(Math.hypot(o.w, o.d))}. Sonst schließen später die Fenster nicht.`,
        'Den Kasten auf festes Gras stellen. Kalte Luft zieht unten durch, und die Wühlmaus freut sich.',
        '',
        [AS, BAND, WW],
        ['24 Edelstahlschrauben 5 × 60']
      ),
      2,
      (X, T) => {
        const nm = p =>
            p.t === 'box'
              ? mv([p])[1] < 0
                ? 'Rückwand'
                : 'Vorderwand'
              : mv([p])[0] < 0
                ? 'Seite links'
                : 'Seite rechts',
          L = [Kb[0], ...Kb.slice(1)].map((p, i) => W.teil('kasten-' + (i + 1), nm(p), [p]));
        bretter(X, T, L);
        X.mal(
          K.griff(T[0], 'messen', [R[0], R[3], 0.25], [-0.5, 1], { mit: T[1], an2: [R[1], R[2], 0.4], n2: [0.5, -1] })
        );
        return L;
      },
      { minuten: 60 }
    );
    schritt(
      W,
      'fenster',
      2,
      S(
        fen.length > 1 ? `${Zahl(fen.length)} Fenster auflegen` : 'Das Fenster auflegen',
        `${fen.length > 1 ? 'Alte Fensterflügel passen gut. Sie liegen' : 'Ein alter Fensterflügel passt gut. Er liegt'} schräg auf dem Kasten, hinten mit zwei Scharnieren angeschlagen. Der Regen läuft nach vorn ab, und die Schräge fängt die tiefe Sonne ein.`,
        'Das Fenster liegt ringsum auf. Ein Streifen Papier, dazwischengeklemmt, lässt sich nirgends herausziehen.',
        'An sonnigen Tagen zu lassen. Schon im März verbrennen die Pflanzen darunter, ein Holzklotz zum Aufstellen gehört dazu.',
        'Alte Rahmen können bleihaltige Farbe tragen. Nicht trocken abschleifen.',
        [AS, 'Schraubendreher', 'Bohrer 2 mm'],
        [`${fen.length} Fensterflügel`, `${fen.length * 2} Scharniere`]
      ),
      2,
      (X, T) => {
        const L = fen.map(([, p], i) =>
          W.teil('fenster-' + (i + 1), 'Fenster ' + (i + 1), p, {
            kg: Math.round(8 * o.d),
            mass: K.massVon(p),
            lager: 'glas',
          })
        );
        K.serie(X, L, T, {
          art: 'legen',
          n: [0, 1],
          n2: [0, -1],
          an: t => [
            [mv(t)[0], hv(t)[3], vo + 0.02],
            [mv(t)[0], hv(t)[2], hi + 0.02],
          ],
          orte: t => [[mv(t)[0], hv(t)[2], hi]],
        });
        return L;
      },
      { minuten: 45 }
    );
    schritt(
      W,
      'erde',
      3,
      S(
        'Gute Erde einfüllen',
        `Die Fenster aufstellen und die Erde einfüllen, halb Gartenerde, halb reifer Kompost, zusammen ${m3(summe(Er))}. Wer im Februar beginnen will, legt darunter zwei Handbreit frischen Pferdemist: Er heizt von unten.`,
        'Die Erde ist fein wie Streusel. Klumpen zerreiben, Steine heraussammeln.',
        'Die Erde sofort bepflanzen. Zwei Wochen geschlossen stehen lassen, dann keimt das Unkraut und lässt sich abharken.',
        '',
        ['Schaufel', 'Rechen', 'Sieb'],
        [`${m3(summe(Er))} Erde und Kompost`]
      ),
      2,
      (X, T) => schuetten(X, T, [W.teil('erde', 'Erde', Er, { mass: null, lager: 'schuett' })], hv(Er)),
      { minuten: 45 }
    );
    const reihen = new Map();
    for (const p of Pf) {
      const k = Math.round(p.c[1] * 20);
      reihen.set(k, [...(reihen.get(k) || []), p]);
    }
    schritt(
      W,
      'saat',
      3,
      S(
        'Säen und angießen',
        `Ab Mitte Februar Salat, Spinat und Radieschen, ${zahl(reihen.size)} Reihen quer, ${cm(o.d / (reihen.size + 1))} auseinander. Die Samen nur dünn mit Erde bedecken und mit feiner Brause angießen. Dann die Fenster schließen.`,
        'Morgens ist die Scheibe innen beschlagen. Dann ist es feucht genug.',
        'Zu dicht säen. Was sich drängt, schießt in die Höhe und kippt um, lieber zweimal im Abstand von zwei Wochen.',
        '',
        ['Pflanzholz', 'Gießkanne mit feiner Brause'],
        ['Samen oder Jungpflanzen', 'Schildchen']
      ),
      2,
      (X, T) =>
        pflanzen(
          X,
          T,
          [...reihen]
            .sort((a, b) => a[0] - b[0])
            .map(([, p], i) =>
              W.teil('reihe-' + (i + 1), 'Reihe ' + (i + 1), p, { kg: 0.5, mass: null, lager: 'klein' })
            )
        ),
      { minuten: 30, nimmt: alles(W) }
    );
  };
  // ---------------------------------------------------------------- brick barbecue ----------------------------------------------------------------
  BAU.grill = W => {
    const { o } = W,
      R = rahmen(o),
      Ma = W.nimm('Mauer'),
      Fw = W.nimm('Feuerwanne'),
      Rs = W.nimm('Rost'),
      Ab = W.nimm('Ablage'),
      h = hv(Ma)[5],
      n = Math.max(3, Math.round(h / 0.0833)),
      steine = Math.round((summe(Ma) / 0.115) * 48),
      m3f = o.w * o.d * 0.8;
    platz(
      W,
      R,
      S(
        'Platz im Windschatten, Material holen',
        `Der Grill braucht ${de(o.w)} × ${m(o.d)} und davor zwei Schritte Platz zum Arbeiten. Rund ${Math.ceil(steine / 10) * 10} frostfeste Klinker, Zement und Sand liegen bereit, bevor der erste Stein gesetzt wird.`,
        'Den Rauch einer Handvoll nassem Laub beobachten: Er zieht vom Haus und von den Nachbarn weg.',
        'Normale Hintermauerziegel nehmen. Sie saugen Wasser, und nach zwei Wintern platzen sie.',
        'Vorher klären, ob unter dem Platz eine Leitung liegt.',
        [BAND, 'Schnur', 'Schubkarre'],
        [
          `${Math.ceil(steine / 10) * 10} Klinker, Normalformat`,
          `${Math.ceil((summe(Ma) * 0.25 * 1800) / 25)} Sack Mauermörtel`,
        ]
      ),
      { saegen: false, minuten: 45 }
    );
    schritt(
      W,
      'fundament',
      1,
      S(
        'Ein Fundament, das der Frost nicht hebt',
        `Eine Grube von ${de(o.w)} × ${m(o.d)} 80 cm tief ausheben. Unten Schotter, obenauf eine Platte aus Beton, 20 cm dick und mit einer Stahlmatte darin. Sie endet knapp unter dem Rasen und ist nicht gezeichnet. Eine Woche hart werden lassen.`,
        'Die Platte ist eben: Eine Murmel bleibt liegen, wo man sie hinlegt.',
        'Auf Gehwegplatten mauern. Der erste Winter hebt sie an, und durch die Fugen läuft ein Riss.',
        'Frischer Beton ätzt. Handschuhe und Brille tragen.',
        ['Spaten', 'Mischkübel', 'Handstampfer', 'Latte zum Abziehen', WW],
        [
          `${de(m3f * 0.6 * 1.8, 1)} t Schotter`,
          `${Math.ceil((o.w * o.d * 0.2 * 320) / 25)} Sack Zement`,
          `${de(o.w * o.d * 0.2 * 1.85, 1)} t Kies 0–16`,
          '1 Baustahlmatte',
        ]
      ),
      3,
      (X, T) => {
        const H = K.haufen(W, W.platz.aushub, m3f);
        X.mal(
          K.griff(T[0], 'graben', [-0.4, R[3], 0], [0, 1], { dauer: 8 }),
          K.griff(T[1], 'graben', [0.4, R[3], 0], [0, 1], { dauer: 8 }),
          K.griff(T[2], 'schaufeln', [W.platz.aushub[0] + 0.6, W.platz.aushub[1], 0.1], [1, 0], {
            teil: H.id,
            dauer: 8,
          })
        );
        X.mal(
          K.griff(T[2], 'mischen', [W.platz.misch[0], W.platz.misch[1], 0.2], [1, 0], { ort: 'misch' }),
          K.griff(T[0], 'giessen', [-0.3, R[3], 0], [0, 1]),
          K.griff(T[1], 'abziehen', [0.4, R[3], 0], [0, 1])
        );
        return [H];
      },
      { minuten: 300, warten: 168 }
    );
    schritt(
      W,
      'mauern',
      1,
      S(
        'Mauern, Schicht für Schicht',
        `${n} Schichten, jede 7,1 cm Stein und 1,2 cm Fuge, bis ${m(h)} Höhe. Die erste Schicht zuerst trocken auslegen. Dann im Verband mauern: Jeder Stein deckt die Fuge unter ihm, an den Ecken greifen die Wände ineinander.`,
        'Nach jeder Schicht Lot und Wasserwaage anlegen. Die Schnur zeigt, ob eine Reihe Bauch bekommt.',
        'Eine Schicht ohne Versatz auf die andere setzen. Dann reißt die Mauer an der durchgehenden Fuge.',
        'Mörtel ist wie Beton ätzend. Handschuhe tragen.',
        ['Maurerkelle', 'Lot', WW, 'Schnur', 'Gummihammer', 'Fugeisen'],
        [`${Math.ceil(steine / 10) * 10} Klinker`, 'Mauermörtel']
      ),
      3,
      (X, T) => {
        const L = K.bahnen(Ma, 'z', K.raster(0, h, h / n)).map((p, i) =>
          W.teil('schicht-' + (i + 1), 'Klinkerschicht ' + (i + 1), p, { mass: null, lager: 'stein' })
        );
        L.forEach((t, i) => {
          const z = hv(t)[5],
            s = i > 0;
          X.mal(
            K.griff(T[0], 'setzen', [hv(t)[0] + 0.06, hv(t)[3], z], [0, 1], {
              teil: t.id,
              mit: T[1],
              an2: [hv(t)[1] - 0.06, hv(t)[3], z],
              n2: [0, 1],
              dauer: s ? 4 : 7,
              schnell: s,
            }),
            K.griff(
              T[2],
              i % 3 === 0 ? 'wasserwaage' : 'mischen',
              i % 3 === 0 ? [0.2, hv(t)[2], z] : [W.platz.misch[0], W.platz.misch[1], 0.2],
              i % 3 === 0 ? [0, -1] : [1, 0],
              Object.assign({ dauer: s ? 4 : 7, schnell: s }, i % 3 === 0 ? {} : { ort: 'misch' })
            )
          );
        });
        return L;
      },
      { minuten: 60 + n * 30, warten: 168, nimmt: W.weg('grube') }
    );
    schritt(
      W,
      'rost',
      2,
      S(
        'Feuerwanne und Rost einlegen',
        `Nach einer Woche ist der Mörtel fest. Die Feuerwanne zwischen die Mauern setzen, ${cm(hv(Rs)[4] - hv(Fw)[5])} darüber den Rost aus Edelstahl. Beide liegen nur auf, so lassen sie sich zum Putzen herausnehmen.`,
        'Der Rost lässt sich herausziehen, ohne zu klemmen. Heiß wird er ein paar Millimeter länger.',
        'Wanne und Rost einmauern. Metall dehnt sich in der Hitze und sprengt die Steine.',
        '',
        ['Handschuhe', WW],
        ['Feuerwanne aus Stahl, 3 mm', 'Grillrost aus Edelstahl']
      ),
      2,
      (X, T) => {
        const L = [
          W.teil('feuerwanne', 'Feuerwanne', Fw, { kg: 14, mass: K.massVon(Fw), lager: 'blech' }),
          W.teil('rost', 'Grillrost', Rs, { kg: 5, mass: K.massVon(Rs), lager: 'blech' }),
        ];
        K.serie(X, L, T, {
          art: 'legen',
          fest: 'klopfen',
          n: [0, 1],
          an: t => [
            [mv(t)[0], hv(t)[3], mv(t)[2]],
            [mv(t)[0], hv(t)[3], mv(t)[2]],
          ],
          orte: t => [[mv(t)[0], hv(t)[3], mv(t)[2]]],
        });
        return L;
      },
      { minuten: 30 }
    );
    schritt(
      W,
      'fertig',
      2,
      S(
        Ab.length ? 'Ablage auflegen und klein anfeuern' : 'Das erste kleine Feuer',
        `${Ab.length ? `Die Platte aus Lärche liegt neben der Glut auf den Mauern, ${cm(hv(Ab)[1] - hv(Ab)[0])} breit, von unten mit zwei Leisten gegen Verrutschen gesichert. ` : ''}Das erste Feuer bleibt klein und brennt eine Stunde: So trocknet der letzte Rest Wasser aus den Fugen, ohne dass etwas reißt.`,
        'Die Steine außen werden handwarm, mehr nicht. Feine Haarrisse im Mörtel sind normal.',
        'Gleich zum Fest kräftig einheizen. Das Wasser in den Fugen wird zu Dampf und sprengt sie.',
        'Ein Eimer Sand oder Wasser steht daneben. Glut nie in die Mülltonne, sie glimmt noch am nächsten Tag.',
        ['Feuerzange', 'Eimer Wasser'],
        [
          ...(Ab.length ? [`Bohlen 4 cm aus Lärche, ${cm(hv(Ab)[1] - hv(Ab)[0])}`, '2 Leisten 4 × 4 cm'] : []),
          'trockenes Buchenholz',
        ] // v25-praxis
      ),
      2,
      (X, T) => {
        const L = einzeln(W, Ab, 'ablage', 'Ablage');
        if (L.length) {
          const t = L[0],
            a = [mv(t)[0], hv(t)[3], hv(t)[5]];
          X.mal(K.griff(T[0], 'legen', a, [0, 1], { teil: t.id, mit: K.schwer(t) ? T[1] : null }));
        }
        X.mal(
          K.griff(T[0], 'legen', [mv(Fw)[0], R[3], 0.6], [-0.2, 1]),
          K.griff(T[1], 'schauen', [mv(Fw)[0] + 0.6, R[3], 0.7], [0.4, 1])
        );
        return L;
      },
      { minuten: 60, nimmt: alles(W) }
    );
    W.annahme(
      'Das Fundament des Grills ist nicht gezeichnet. Steinzahl für Normalformat mit Fuge, rund 48 Stück je Quadratmeter.'
    );
  };
  // ---------------------------------------------------------------- insect hotel ----------------------------------------------------------------
  BAU.insektenhotel = W => {
    const { o } = W,
      R = rahmen(o),
      P = W.nimm('Pfosten'),
      Ka = W.nimm('Kasten'),
      Fu = W.nimm('Füllung'),
      Zb = W.nimm('Zwischenboden'),
      Da = W.nimm('Dach'),
      h = hv(Ka),
      an = t => [
        [mv(t)[0], hv(t)[3], mv(t)[2]],
        [mv(t)[0], hv(t)[3], mv(t)[2]],
      ],
      NAME = { scheitend: 'Hartholzklotz mit Bohrungen', stroh: 'Schilfhalme', ton: 'Lehmziegel mit Löchern' };
    platz(
      W,
      R,
      S(
        'Sonniger Platz, Bretter sägen',
        `Die Wildbienen mögen es warm und trocken: volle Sonne, die Front nach Süden bis Südosten, davor blüht etwas. Die Bretter für einen Kasten von ${de((h[1] - h[0]) * 100, 0)} × ${cm(h[5] - h[4])} sägen, dazu den Zwischenboden und das Dach.`,
        'Morgens um neun scheint die Sonne auf den Platz. Dann sind die Bienen früh auf den Flügeln.',
        'Das Hotel unter einen Baum hängen. Dort ist es feucht, und die Meisen haben es zu leicht.',
        '',
        [BAND, 'Handsäge', 'Winkel'],
        ['Bretter 2 cm, unbehandelt', '1 Kantholz 9 × 9', 'Dachpappe']
      ),
      { minuten: 45 }
    );
    schritt(
      W,
      'pfosten',
      1,
      S(
        'Den Pfosten fest verankern',
        `Eine Einschlaghülse senkrecht einschlagen (nicht gezeichnet) und den Pfosten 9 × 9 cm hineinstellen, ${cm(hv(P)[5])} über dem Boden. So kommen Ameisen und Nässe schlechter heran.`,
        'Kräftig rütteln: Der Pfosten zittert höchstens. In einem schwankenden Hotel nistet niemand.',
        HUELSE,
        '',
        ['Vorschlaghammer', 'Schlagklotz', WW],
        ['1 Einschlaghülse 91 × 91']
      ),
      2,
      (X, T) => pfosten(X, T, einzeln(W, P, 'pfosten', 'Pfosten')),
      { minuten: 30 }
    );
    schritt(
      W,
      'kasten',
      2,
      S(
        'Den Kasten bauen und aufsetzen',
        'Die vier Bretter auf dem Tisch zum Rahmen verschrauben, hinten eine Rückwand dagegen. Dann auf den Pfosten setzen und von innen durch den Boden festschrauben, bevor die Füllung hineinkommt.',
        'Der Kasten steht waagerecht, die offene Seite schaut zur Sonne.',
        'Lack oder Holzschutzmittel verwenden. Der Geruch hält die Bienen für Jahre fern.',
        '',
        [AS, WW, 'Bohrer 3 mm'],
        ['16 Schrauben 4 × 45', '2 Schrauben 6 × 100']
      ),
      2,
      (X, T) => {
        const A = Ka.sort((a, b) => hv([a])[4] - hv([b])[4] || mv([a])[0] - mv([b])[0]),
          nm = p =>
            hv([p])[1] - hv([p])[0] > hv([p])[5] - hv([p])[4]
              ? mv([p])[2] < (h[4] + h[5]) / 2
                ? 'Boden'
                : 'Deckel'
              : mv([p])[0] < 0
                ? 'Seite links'
                : 'Seite rechts',
          L = A.map((p, i) => W.teil('kasten-' + (i + 1), nm(p), [p]));
        K.serie(X, L, T, { art: 'setzen', pruef: 'wasserwaage', n: [0, 1], an, orte: t => an(t).slice(0, 1) });
        return L;
      },
      { minuten: 60 }
    );
    schritt(
      W,
      'fuellen',
      2,
      S(
        'Mit dem Richtigen füllen',
        'In trockene Hartholzklötze Löcher von 2 bis 9 mm bohren, fingertief und quer zur Faser, und jedes sauber ausschleifen. Daneben Schilf- und Bambushalme, hinten geschlossen, und Lehm mit Löchern. Alles dicht packen.',
        'Mit dem kleinen Finger über die Löcher fahren: Kein Span steht ab. An Splittern reißen sich die Bienen die Flügel auf.',
        'Tannenzapfen, Stroh und Lochziegel hineinstopfen. Das sieht nett aus, aber darin wohnt keine Wildbiene.',
        '',
        ['Akkubohrer', 'Bohrer 2 bis 9 mm', 'Schleifpapier', 'Gartenschere'],
        ['Klötze aus Buche oder Esche', 'Schilf- und Bambushalme', 'Lehm']
      ),
      2,
      (X, T) => {
        const A = Fu.sort((a, b) => hv([a])[4] - hv([b])[4]),
          zb = Zb.length ? hv(Zb)[4] : 1e9,
          teil = p =>
            W.teil('fuellung-' + (Fu.indexOf(p) + 1), NAME[p.m] || 'Füllung', [p], {
              kg: p.m === 'stroh' ? 1 : undefined,
            }),
          unten = A.filter(p => mv([p])[2] < zb).map(teil),
          boden = Zb.map(p => W.teil('zwischenboden', 'Zwischenboden', [p])),
          oben = A.filter(p => mv([p])[2] >= zb).map(teil),
          L = [...unten, ...boden, ...oben];
        K.serie(X, L, T, { art: 'setzen', fest: 'klopfen', n: [0, 1], an, orte: t => an(t).slice(0, 1) });
        return L;
      },
      { minuten: 90 }
    );
    schritt(
      W,
      'dach',
      2,
      S(
        'Ein Dach mit Überstand',
        `Das Dach steht vorn ${cm(hv(Da)[3] - h[3])} über und hält den Schlagregen ab. Mit Dachpappe beziehen, die Kanten umschlagen und unten antackern. Davor ein Drahtgitter mit 3 cm Maschen, es hält die Spechte fern (nicht gezeichnet).`,
        'Nach dem nächsten Regen sind die Halme trocken.',
        'Das Hotel im Winter ins Warme holen. Die Brut braucht die Kälte und schlüpft sonst mitten im Januar.',
        '',
        [AS, 'Tacker', 'Cuttermesser'],
        ['Dachpappe', '6 Schrauben 4 × 45', 'Kaninchendraht, 3 cm']
      ),
      2,
      (X, T) => {
        const L = einzeln(W, Da, 'dach', 'Dach', { kg: 4 });
        K.serie(X, L, T, { art: 'setzen', n: [0, 1], an, orte: t => an(t).slice(0, 1) });
        X.mal(T.map((w, i) => K.griff(w, 'schauen', [i ? 0.2 : -0.2, 0.2, 1.3], [i ? 0.4 : -0.4, 1], { dauer: 5 })));
        return L;
      },
      { minuten: 30, nimmt: alles(W) }
    );
  };
  // ---------------------------------------------------------------- timber terrace ----------------------------------------------------------------
  BAU.holzdeck = W => {
    const { o } = W,
      R = rahmen(o),
      an = !!o.an;
    K.anfang(W, R, an);
    K.betonpunkte(W, W.nimm('Fundament'), 0.3, an, { schuh: false });
    K.holzdeck(W, [2, 3], { an });
    K.gelaender(W, 3);
    K.schluss(W, R, false);
  };
  // natur-tierchen: nest box, feeder, heaps of leaves and of stones, hedgehog's hut
  Object.assign(BAU, TIERWERK({ S, de, m, cm, zahl, platz, schritt, alles, hv, mv, rahmen, BAND, WW, AS, K: () => K }));
  // true: planned. The rest of the parts (none, when everything has its name) falls to the general step of its phase
  function plan(W, werkzeug) {
    const f = BAU[W.B.typ];
    K = werkzeug;
    if (GBHIRNWERK.typen.includes(W.B.typ)) return GBHIRNWERK.plan(W, K, { platz, schritt, alles }); // natur-hirnholz
    if (!f) return VSWERK.plan(W, werkzeug, S); // natur-versorgung: a device brings its steps along
    f(W);
    return true;
  }
  return { plan, typen: [...Object.keys(BAU), ...GBHIRNWERK.typen] };
})();
if (typeof window !== 'undefined') window.GBWKLEIN = GBWKLEIN;
