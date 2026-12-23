// ===================== natur-tierchen: how the things for the animals are built, step by step (TIERWERK, pure) =====================
// The plans of gbau/gb_mehr_tierchen.js: nest box, feeder, heap of leaves, heap of stones, hedgehog's hut. Written like the small things of
// gb_werk_klein.js, which takes them in (one line there) and lends its helpers: TIERWERK(H) → { typ: W => … }. The parts are taken by the names
// the builder gives them; what they weigh stands with them (p.kg).
export const TIERWERK = H => {
  const { S, de, cm, zahl, m, platz, schritt, alles, hv, mv, rahmen, BAND, WW, AS } = H,
    K = () => H.K(),
    BAU = {};
  // every piece a component of its own: name(p, i), x: what W.teil wants besides the weight
  const je = (W, P, id, name, x) =>
    P.map((p, i) =>
      W.teil(
        P.length > 1 ? `${id}-${i + 1}` : id,
        typeof name === 'function' ? name(p, i) : P.length > 1 ? `${name} ${i + 1}` : name,
        [p],
        Object.assign({ kg: p.kg || 1, lager: 'bretter' }, x)
      )
    );
  // held at its front (or where v says), a little above its middle
  const vorn = t => {
    const h = hv(t),
      p = [mv(t)[0], h[3], mv(t)[2]];
    return [p, p];
  };
  // a board that lies aslant: its size without the slope (the box round it is higher)
  const schraeg = (P, dick) => {
    const h = hv(P);
    return [dick, Math.round((h[3] - h[2]) * 100), Math.round((h[1] - h[0]) * 100)].sort((a, b) => a - b);
  };
  const reihe = (X, L, T, x) =>
    K().serie(X, L, T, Object.assign({ art: 'setzen', n: [0, 1], an: vorn, orte: t => vorn(t).slice(0, 1) }, x));
  const schauen = (X, T, z, d = 0.5) =>
    X.mal(T.map((w, i) => K().griff(w, 'schauen', [i ? 0.25 : -0.25, d, z], [i ? 0.4 : -0.4, 1], { dauer: 5 })));
  // ---------------------------------------------------------------- nest box ----------------------------------------------------------------
  const FUER = {
    kohl: ['Kohlmeise', '32 mm', 'Forstnerbohrer 32 mm'],
    blau: ['Blaumeise', '27 mm', 'Forstnerbohrer 27 mm'],
    star: ['Star', '47 mm', 'Lochsäge 47 mm'],
    halb: ['Rotkehlchen', '', 'Stichsäge'],
  };
  BAU.nistkasten = W => {
    const { o } = W,
      R = rahmen(o),
      [wer, loch, bohrer] = FUER[o.fuer] || FUER.kohl,
      halb = o.fuer === 'halb',
      Pf = W.nimm('Pfahl'),
      Le = W.nimm('Leiste'),
      Rw = W.nimm('Rückwand'),
      Se = W.nimm('Seite'),
      Bo = W.nimm('Boden'),
      Vo = W.nimm('Vorderwand'),
      El = W.nimm('Einflug'),
      Da = W.nimm('Dach'),
      Pa = W.nimm('Dachpappe'),
      h = hv([...Rw, ...Se, ...Vo]);
    platz(
      W,
      R,
      S(
        halb ? 'Bretter sägen, die Front halb offen' : 'Bretter sägen, das Loch bohren',
        `Aus 2 cm dicken, ungehobelten Brettern die Teile für einen Kasten von ${de((h[1] - h[0]) * 100, 0)} × ${cm(h[5] - h[4])} sägen. ` +
          (halb
            ? `Die Vorderwand reicht nur bis zur halben Höhe: So mag es das ${wer}, auch Bachstelze und Hausrotschwanz ziehen ein.`
            : `Das Loch misst ${loch}, so passt die Art „${wer}“ hindurch. Seine Unterkante liegt mindestens 17 cm über dem Boden, damit keine Pfote bis ins Nest reicht.`),
        'Innen bleibt das Holz rau. An glatten Wänden kommen die Jungen nicht nach oben.',
        'Eine Sitzstange unter das Loch schrauben. Die Meise braucht sie nicht, der Specht und die Katze schon.',
        '',
        [BAND, 'Handsäge', 'Winkel', bohrer],
        ['Fichtenbretter 2 cm, sägerau', `1 Robinienpfahl 8 cm, ${m(Math.ceil((hv(Pf)[5] + 0.6) * 2) / 2)}`]
      ),
      { minuten: 60 }
    );
    schritt(
      W,
      'pfahl',
      1,
      S(
        'Den Pfahl setzen',
        `Mit dem Lochspaten 60 cm tief graben, den Pfahl hineinstellen und die Erde lagenweise feststampfen. Er ragt ${cm(hv(Pf)[5])} aus dem Boden, ringsum bleibt die Flugbahn frei.`,
        'Die Wasserwaage liegt an zwei Seiten des Pfahls an, bevor die Erde hineinkommt.',
        'Den Pfahl neben einen Ast stellen, von dem ein Marder hinüberspringen kann.',
        '',
        ['Lochspaten', 'Stampfer', WW],
        ['1 Blechmanschette gegen Katzen, 40 cm hoch (nicht gezeichnet)']
      ),
      2,
      (X, T) => {
        const L = je(W, Pf, 'pfahl', 'Pfahl', { lager: 'holz' });
        X.mal(K().griff(T[0], 'graben', [0, 0.06, 0], [0, 1], { dauer: 8 }));
        reihe(X, L, T, {
          pruef: 'wasserwaage',
          fest: 'stampfen',
          an: t => [
            [0, 0.05, 1.1],
            [0, 0.05, 1.1],
          ],
          orte: () => [[0, 0.06, 0.02]],
        });
        return L;
      },
      { minuten: 45 }
    );
    schritt(
      W,
      'kasten',
      2,
      S(
        'Rückwand, Seiten und Boden',
        'Die Rückwand mit der Leiste an den Pfahl schrauben, dann die Seiten und den Boden daran. In den Boden vier Löcher von 6 mm bohren, damit Feuchtigkeit abläuft.',
        'Der Kasten neigt sich eine Spur nach vorn. So läuft kein Regen ins Loch.',
        'Die Schrauben von innen setzen. Ihre Spitzen ragen dann in den Garten oder ins Nest.',
        'Auf der Leiter hält immer einer unten fest.',
        [AS, 'Bohrer 3 und 6 mm', 'Leiter', WW],
        ['14 Schrauben 4 × 45', '2 Schrauben 6 × 120']
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, Le, 'leiste', 'Leiste'),
          ...je(W, Rw, 'rueckwand', 'Rückwand'),
          ...je(W, Se, 'seite', p => (p.bg === 'l' ? 'Seite links' : 'Seite rechts')),
          ...je(W, Bo, 'boden', 'Boden mit vier Löchern'),
        ];
        return (reihe(X, L, T, { pruef: 'wasserwaage' }), L);
      },
      { minuten: 45 }
    );
    schritt(
      W,
      'front',
      2,
      S(
        halb ? 'Die halbe Vorderwand' : 'Die Vorderwand zum Aufklappen',
        halb
          ? 'Die halbhohe Vorderwand von beiden Seiten mit je einer Schraube halten. Zum Säubern lässt sie sich herausdrehen. Den Kasten in ein Dickicht aus Efeu oder Kletterrosen hängen, sonst holt ihn die Elster leer.'
          : `Die Vorderwand oben mit zwei Nägeln als Scharnier halten, unten mit einem drehbaren Haken schließen. ${o.fuer === 'star' ? 'Die Kante des Lochs glatt schleifen.' : 'Um das Loch ein Blech schrauben, damit der Buntspecht es nicht aufhackt.'}`,
        'Nach Osten oder Südosten drehen: nicht in die pralle Mittagssonne, nicht zur Wetterseite.',
        'Die Front festleimen. Der Kasten muss jedes Jahr im September ausgeräumt und ausgebürstet werden.',
        '',
        [AS, 'Hammer', 'Kompass'],
        halb
          ? ['2 Schrauben 4 × 60']
          : ['2 Nägel 60 mm', '1 Fensterhaken', ...(o.fuer === 'star' ? [] : ['1 Lochblech 7 × 7 cm'])]
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, Vo, 'front', 'Vorderwand'),
          ...je(
            W,
            El,
            'einflug',
            halb ? 'Erste Halme' : o.fuer === 'star' ? 'Einflugloch, geschliffen' : 'Blech am Einflugloch',
            {
              lager: 'klein',
              mass: null,
            }
          ),
        ];
        return (reihe(X, L, T), L);
      },
      { minuten: 30 }
    );
    schritt(
      W,
      'dach',
      2,
      S(
        'Das Dach mit Überstand',
        'Das Dachbrett steht vorn 5 cm über und wird von oben in die Rückwand und die Seiten geschraubt. Dachpappe darüber, die Kanten umschlagen und unten antackern. Außen darf Leinöl ans Holz, innen nichts.',
        'Ein Eimer Wasser über das Dach: Innen bleibt der Boden trocken.',
        'Bis zum Frühjahr warten. Meisen suchen ihre Höhle schon im Winter und schlafen in kalten Nächten darin.',
        '',
        [AS, 'Tacker', 'Cuttermesser', 'Pinsel'],
        ['4 Schrauben 4 × 45', 'Dachpappe 25 × 25 cm', 'Leinöl']
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, Da, 'dach', 'Dachbrett', { mass: schraeg(Da, 1.8) }),
          ...je(W, Pa, 'pappe', 'Dachpappe', { lager: 'platten', mass: schraeg(Pa, 0.2) }),
        ];
        reihe(X, L, T);
        schauen(X, T, 1.5);
        return L;
      },
      { minuten: 30, nimmt: alles(W) }
    );
  };
  // ---------------------------------------------------------------- bird feeder ----------------------------------------------------------------
  BAU.futterhaus = W => {
    const { o } = W,
      R = rahmen(o),
      St = W.nimm('Stamm'),
      Sb = W.nimm('Strebe'),
      Ti = W.nimm('Tisch'),
      Ra = W.nimm('Rand'),
      Pf = W.nimm('Pfosten'),
      Gi = W.nimm('Giebel'),
      Da = W.nimm('Dachseite'),
      Fi = W.nimm('First'),
      Fu = W.nimm('Futter'),
      Kn = W.nimm('Knödel'),
      t = hv(Ti);
    platz(
      W,
      R,
      S(
        'Freier Platz, Teile zuschneiden',
        `Zwei bis drei Meter neben einer Hecke, drei Meter weg vom nächsten Fenster, gut zu sehen vom Lieblingsplatz. Den Tisch von ${de((t[1] - t[0]) * 100, 0)} × ${cm(t[3] - t[2])}, vier Randleisten, vier Pfosten und zwei Giebel aus Lärche sägen.`,
        'Ringsum zwei Meter kurzer Rasen: Eine Katze, die anschleicht, wird früh gesehen.',
        'Das Haus dicht ans Fenster stellen. Aufgescheuchte Vögel fliegen gegen die Scheibe.',
        '',
        [BAND, 'Handsäge', 'Winkel', 'Spaltmesser'],
        ['1 Birkenstamm 10 cm', 'Lärchenbretter 2 cm', '48 Lärchenschindeln']
      ),
      { minuten: 90 }
    );
    schritt(
      W,
      'stamm',
      1,
      S(
        'Den Birkenstamm aufstellen',
        `Eine Bodenhülse für runde Pfosten einschlagen (nicht gezeichnet), den Stamm hineinstellen und festschrauben. Er endet ${cm(hv(St)[5])} über dem Boden, in Augenhöhe steht später das Futter.`,
        'Der Stamm steht im Lot und wackelt nicht, wenn eine Amsel landet und eine zweite sie vertreibt.',
        'Frische Birke in die Erde graben. Sie fault am Boden schon im zweiten Winter durch.',
        '',
        ['Vorschlaghammer', WW, 'Schraubenschlüssel'],
        ['1 Bodenhülse rund, 10 cm', '4 Schlüsselschrauben']
      ),
      2,
      (X, T) => {
        const L = je(W, St, 'stamm', 'Birkenstamm', { lager: 'holz' });
        X.mal(K().griff(T[0], 'haemmern', [0, 0.06, 0.05], [0, 1], { dauer: 6 }));
        reihe(X, L, T, {
          pruef: 'wasserwaage',
          an: () => [
            [0, 0.05, 1.05],
            [0, 0.05, 1.05],
          ],
          orte: () => [[0, 0.06, 0.1]],
        });
        return L;
      },
      { minuten: 30 }
    );
    schritt(
      W,
      'tisch',
      2,
      S(
        'Der Tisch und sein Rand',
        'Den Tisch mittig auf den Stamm schrauben und mit zwei Streben abstützen. Die vier Randleisten darauf, an den Ecken bleibt je ein Spalt von 3 cm.',
        'Etwas Wasser auf den Tisch gießen: Es läuft an den Ecken ab und bleibt nirgends stehen.',
        'Den Rand ringsum schließen. Dann schwimmt das Futter nach dem ersten Regen und schimmelt.',
        '',
        [AS, WW, 'Bohrer 4 mm'],
        ['3 Schrauben 6 × 100', '12 Schrauben 4 × 45']
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, Ti, 'tisch', 'Tisch'),
          ...je(W, Sb, 'strebe', 'Strebe', { lager: 'holz' }),
          ...je(W, Ra, 'rand', 'Randleiste'),
        ];
        return (reihe(X, L, T, { pruef: 'wasserwaage' }), L);
      },
      { minuten: 45 }
    );
    schritt(
      W,
      'pfosten',
      2,
      S(
        'Vier Pfosten, zwei Giebel',
        'Die Pfosten in die Ecken stellen und von unten durch den Tisch verschrauben. Außen die beiden Giebeldreiecke dagegen, sie halten alles im Winkel.',
        'Von oben gesehen stehen die Pfosten im Rechteck: Beide Diagonalen sind gleich lang.',
        'Die Pfosten nur leimen. Leim hält draußen nicht einen Winter.',
        '',
        [AS, 'Winkel', 'Schraubzwinge'],
        ['8 Schrauben 4 × 60', '8 Schrauben 4 × 35']
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, Pf, 'pfosten', 'Pfosten', { lager: 'holz' }),
          ...je(W, Gi, 'giebel', p => (mv([p])[0] < 0 ? 'Giebel links' : 'Giebel rechts')),
        ];
        return (reihe(X, L, T), L);
      },
      { minuten: 45 }
    );
    schritt(
      W,
      'dach',
      2,
      S(
        'Mit Schindeln decken',
        'Auf jede Seite drei Reihen Schindeln, unten beginnen. Jede Reihe überdeckt die untere um ein Drittel, und keine Fuge liegt über einer Fuge. Zum Schluss die Firstleiste.',
        'Das Dach steht ringsum eine Handbreit über, das Futter bleibt auch bei Wind trocken.',
        'Die Schindeln pressen. Bei Nässe quellen sie und werfen sich, zwischen zweien bleiben 3 mm Luft.',
        '',
        ['Hammer', 'Spaltmesser', BAND],
        ['48 Lärchenschindeln', '100 Edelstahlnägel 30 mm', '1 Firstleiste']
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, Da, 'dachseite', p => (mv([p])[1] < 0 ? 'Dachseite hinten' : 'Dachseite vorn'), {
            lager: 'platten',
            mass: null,
          }),
          ...je(W, Fi, 'first', 'Firstleiste'),
        ];
        return (reihe(X, L, T, { fest: 'haemmern' }), L);
      },
      { minuten: 90 }
    );
    schritt(
      W,
      'futter',
      2,
      S(
        'Das erste Futter',
        'Sonnenblumenkerne für Meisen und Finken, Haferflocken in Fett für Rotkehlchen und Amsel, zwei Meisenknödel ohne Plastiknetz an die Giebel. Lieber jeden Tag eine Handvoll als einmal in der Woche viel.',
        'Nach einer Woche kommen die ersten Meisen, nach zwei Wochen sitzt meist schon ein Spatzenschwarm darin.',
        'Brot und Gesalzenes auslegen. Davon werden die Vögel krank.',
        'Den Tisch jede Woche ausfegen und dabei Handschuhe tragen.',
        ['Handfeger', 'Eimer'],
        ['Sonnenblumenkerne', 'Fettfutter', '2 Meisenknödel']
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, Fu, 'futter', 'Körner und Flocken', { lager: 'schuett', mass: null }),
          ...je(W, Kn, 'knoedel', 'Meisenknödel', { lager: 'klein', mass: null }),
        ];
        reihe(X, L, T, { fest: null });
        schauen(X, T, 1.4);
        return L;
      },
      { minuten: 10, nimmt: alles(W) }
    );
  };
  // ---------------------------------------------------------------- heap of leaves ----------------------------------------------------------------
  BAU.laubhaufen = W => {
    const { o } = W,
      R = rahmen(o),
      As = W.nimm('Ast'),
      La = W.nimm('Laub').sort((a, b) => hv([a])[4] - hv([b])[4] || hv([a])[5] - hv([b])[5]),
      Re = W.nimm('Reisig');
    platz(
      W,
      R,
      S(
        'Eine ruhige Ecke suchen',
        `Halbschatten unter Sträuchern, windgeschützt und weit weg vom Mäher: Der Haufen braucht ${de(o.w)} × ${m(o.d)}. Das Gras bleibt stehen, nur grobe Steine wegräumen.`,
        'Nach einem Regentag steht an der Stelle keine Pfütze. Nasses Laub wärmt nicht.',
        'Den Haufen neben die Feuerstelle legen. Bis zum Frühjahr hat ihn jemand mit Brennstoff verwechselt.',
        '',
        [BAND, 'Rechen', 'Gartenschere'],
        ['Äste, daumendick', 'Reisig', 'trockenes Laub von Buche, Hasel, Obstbäumen']
      ),
      { saegen: false, minuten: 15 }
    );
    schritt(
      W,
      'geruest',
      1,
      S(
        'Ein Gerüst aus Ästen',
        `Daumendicke Äste vom Rand zur Mitte aneinanderlehnen, bis eine flache Kuppel von ${cm(hv(As)[5])} steht. Darunter bleibt es hohl, und auf einer Seite ein Eingang so breit wie eine Hand.`,
        'Ein Fußball passt darunter. So viel Platz braucht ein Igel samt Nest.',
        'Das Laub gleich auf den Boden schütten. Es sackt zusammen, und niemand kommt hinein.',
        '',
        ['Astschere', 'Handschuhe'],
        ['15 bis 20 Äste, 60 bis 90 cm']
      ),
      2,
      (X, T) => {
        const L = je(W, As, 'ast', 'Äste', { lager: 'holz', mass: null });
        return (reihe(X, L, T, { fest: null }), L);
      },
      { minuten: 25 }
    );
    schritt(
      W,
      'laub',
      2,
      S(
        'Laub von unten nach oben',
        `Trockenes Laub ringsum anlegen und nach oben arbeiten, mindestens 30 cm dick. Der Eingang bleibt frei. Am Ende ist der Haufen ${cm(o.h)} hoch.`,
        'Eine Hand tief hineingesteckt fühlt sich das Laub trocken an und raschelt.',
        'Rasenschnitt darunter mischen. Er fault, wird heiß und schimmelt.',
        '',
        ['Rechen', 'Laubkorb'],
        ['4 bis 6 Körbe Laub']
      ),
      2,
      (X, T) => {
        const L = je(W, La, 'laub', (p, i) => `Laub, Ring ${i + 1}`, { lager: 'schuett', mass: null });
        return (reihe(X, L, T, { fest: null, schnell: true, art: 'schaufeln' }), L);
      },
      { minuten: 30 }
    );
    schritt(
      W,
      'reisig',
      2,
      S(
        'Reisig gegen den Wind',
        'Zweige kreuz und quer darüberlegen, die dicken Enden nach unten. Vor dem Eingang liegt etwas loses Laub: Damit polstert der Igel selbst.',
        'Beim nächsten Sturm bleibt alles liegen.',
        'Zwischen Oktober und April nachsehen, ob jemand darin wohnt. Ein geweckter Igel verbraucht Fett, das ihm im März fehlt.',
        'Im Frühjahr erst ab Mai und von Hand abtragen, nie mit der Gabel.',
        ['Handschuhe', 'Gartenschere'],
        ['1 Arm voll Reisig']
      ),
      2,
      (X, T) => {
        const L = je(W, Re, 'reisig', 'Reisig', { lager: 'holz', mass: null });
        reihe(X, L, T, { fest: null });
        schauen(X, T, 0.5, o.d / 2);
        return L;
      },
      { minuten: 10, nimmt: alles(W) }
    );
  };
  // ---------------------------------------------------------------- heap of field stones ----------------------------------------------------------------
  BAU.steinhaufen = W => {
    const { o } = W,
      R = rahmen(o),
      Sa = W.nimm('Sand'),
      Gr = W.nimm('Findling'),
      Mi = W.nimm('Stein'),
      Wu = W.nimm('Wurzel'),
      Kr = W.nimm('Kräuter');
    platz(
      W,
      R,
      S(
        'In die Sonne, 80 cm tief graben',
        `Die Stelle von ${de(o.w)} × ${m(o.d)} liegt von morgens bis abends in der Sonne. Hinten, wo die Steine hinkommen, eine Mulde von 80 cm graben: Dort unten bleibt es im Winter frostfrei. Den Aushub auf der Nordseite anhäufen.`,
        'Der Grund der Mulde fällt leicht ab oder besteht aus Kies, damit kein Wasser stehen bleibt.',
        'Nur auf den Rasen schichten. Im Januar friert es dann bis in die letzte Ritze.',
        'Vor dem Graben prüfen, ob dort Leitungen liegen.',
        ['Spaten', 'Schaufel', 'Schubkarre', BAND],
        ['Kies für den Grund (nicht gezeichnet)']
      ),
      { saegen: false, haufen: o.w * o.d * 0.3, minuten: 180 }
    );
    schritt(
      W,
      'sand',
      1,
      S(
        'Ein Bett aus Sand',
        'Vorn, zur Sonne hin, ungewaschenen Sand 30 cm tief einfüllen und flach auslaufen lassen. Darin graben die Weibchen der Zauneidechse im Juni ihre Eier ein.',
        'Eine Handvoll feuchter Sand hält zusammen, wenn man sie drückt.',
        'Spielsand nehmen. Er ist gewaschen und rieselt, die Gänge fallen gleich wieder zu.',
        '',
        ['Schaufel', 'Rechen', 'Schubkarre'],
        [`${de(o.w * o.d * 0.35 * 0.3, 1)} m³ ungewaschener Sand`]
      ),
      2,
      (X, T) => {
        const L = je(W, Sa, 'sand', 'Sandbett', { lager: 'schuett', mass: null });
        X.mal(K().griff(T[0], 'schaufeln', vorn(L[0])[0], [0, 1], { teil: L[0].id, dauer: 7 }));
        X.mal(K().griff(T[1], 'abziehen', vorn(L[0])[0], [0.3, 1]));
        return L;
      },
      { minuten: 45 }
    );
    schritt(
      W,
      'gross',
      2,
      S(
        'Die großen Steine zuerst',
        `${zahl(Gr.length)[0].toUpperCase() + zahl(Gr.length).slice(1)} große Steine halb in den Boden setzen, die flache Seite leicht nach hinten geneigt. Dazwischen bleiben Lücken so breit wie zwei Finger.`,
        'Mit beiden Füßen daraufsteigen: Kein Stein kippelt.',
        'Die Fugen mit Mörtel oder Erde füllen. Gerade in die Lücken soll es ja hineingehen.',
        'Mit geradem Rücken aus den Knien heben, Sicherheitsschuhe tragen und die Finger nie unter den Stein legen.',
        ['Sackkarre', 'Brechstange', 'Handschuhe'],
        ['Feldsteine oder Bruchsteine 30 bis 40 cm']
      ),
      3,
      (X, T) => {
        const L = Gr.map((p, i) =>
          W.teil(`findling-${i + 1}`, `Großer Stein ${i + 1}`, [p], { kg: p.kg, lager: 'stein', mass: p.mass })
        );
        return (reihe(X, L, T, { fest: null }), L);
      },
      { minuten: 30 + Gr.length * 5 }
    );
    schritt(
      W,
      'klein',
      2,
      S(
        'Kleinere locker darauf',
        `Die kleineren Steine in Lagen darüberlegen, bis der Haufen rund ${cm(o.h)} hoch ist. Flache Steine nach Süden: Auf ihnen wärmen sich die Eidechsen am Morgen.`,
        'Überall bleiben Spalten von 2 bis 5 cm. Durch sie passt die Eidechse, aber keine Katzenpfote.',
        'Die Steine werfen. Sie verkeilen sich, und die Lücken sind zu.',
        '',
        ['Handschuhe', 'Eimer'],
        ['Steine 10 bis 25 cm, gemischt']
      ),
      2,
      (X, T) => {
        const L = Mi.map((p, i) =>
          W.teil(`stein-${i + 1}`, `Steine, Schicht ${i + 1} (${p.zahl} Stück)`, [p], {
            kg: p.kg,
            lager: 'stein',
            mass: p.mass,
          })
        );
        return (reihe(X, L, T, { fest: null }), L);
      },
      { minuten: 60 }
    );
    schritt(
      W,
      'gruen',
      2,
      S(
        'Wurzel, Thymian, Mauerpfeffer',
        'Obenauf eine alte Wurzel oder einen dicken Ast legen. An den Fuß Thymian und Mauerpfeffer setzen, sie mögen es heiß und mager. Ringsum einen Meter Gras hoch stehen lassen.',
        'Im zweiten Sommer blüht es am Fuß, und an warmen Vormittagen liegt jemand auf der Wurzel.',
        'Mit dem Rasenmäher bis an die Steine fahren. Im hohen Saum jagen die Eidechsen und verstecken sich.',
        '',
        ['Pflanzkelle', 'Gießkanne'],
        ['1 Wurzel', '6 Thymian', '4 Mauerpfeffer']
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, Wu, 'wurzel', 'Wurzel', { lager: 'holz', mass: null }),
          ...je(W, Kr, 'kraeuter', 'Thymian und Mauerpfeffer', { lager: 'klein', mass: null }),
        ];
        reihe(X, L, T, { fest: null });
        X.mal(K().griff(T[0], 'giessen', vorn(L[L.length - 1])[0], [0, 1]));
        return L;
      },
      { minuten: 30, nimmt: alles(W) }
    );
  };
  // ---------------------------------------------------------------- hedgehog's hut ----------------------------------------------------------------
  BAU.igelhaus = W => {
    const { o } = W,
      R = rahmen(o),
      Zi = W.nimm('Ziegel'),
      Wa = W.nimm('Wand'),
      Tr = W.nimm('Trennwand'),
      Po = W.nimm('Polster'),
      De = W.nimm('Deckel'),
      Pa = W.nimm('Dachpappe'),
      Gr = W.nimm('Grün'),
      Zw = W.nimm('Zweige'),
      Lr = W.nimm('Laub'),
      NAME = { h: 'Rückwand', l: 'Seitenwand links', r: 'Seitenwand rechts', v: 'Vorderwand mit Eingang' };
    platz(
      W,
      R,
      S(
        'Schattiger Platz, Bretter sägen',
        `Unter eine Hecke oder an die Nordseite einer Wand, der Eingang schaut nach Osten oder Süden. Wände für eine Kiste von ${de(o.w * 100, 0)} × ${de(o.d * 100, 0)} × ${cm(o.h)} sägen, dazu Trennwand und Deckel. In die Vorderwand links unten eine Öffnung von 13 × 13 cm.`,
        'Der Eingang ist 13 cm breit. Ein Igel passt hindurch, die meisten Katzen drehen um.',
        'Behandeltes oder altes, gestrichenes Holz nehmen. Der Igel liegt Monate mit der Nase daran.',
        '',
        [BAND, 'Stichsäge', 'Winkel'],
        ['Fichtenbretter 2 cm, unbehandelt', 'Dachpappe', '4 Ziegelsteine']
      ),
      { minuten: 60 }
    );
    schritt(
      W,
      'auflager',
      1,
      S(
        'Auf Ziegel statt ins Nasse',
        'Den Boden eben abziehen und die Ziegelsteine in zwei Reihen auslegen. Einen Holzboden braucht das Haus nicht: Unter dem Laub bleibt die blanke Erde.',
        'Die Wasserwaage liegt auf beiden Reihen gerade, dann klemmt später kein Deckel.',
        'Das Haus in eine Senke stellen. Beim ersten Tauwetter läuft es voll.',
        '',
        ['Schaufel', WW],
        ['4 Ziegelsteine']
      ),
      2,
      (X, T) => {
        const L = je(W, Zi, 'ziegel', 'Ziegelreihe', { lager: 'stein' });
        return (reihe(X, L, T, { fest: null, pruef: 'wasserwaage' }), L);
      },
      { minuten: 20 }
    );
    schritt(
      W,
      'waende',
      2,
      S(
        'Vier Wände verschrauben',
        'Rückwand und Seiten auf die Ziegel stellen und verschrauben, zuletzt die Vorderwand mit dem Eingang. Oben in die Rückwand zwei Löcher von 1 cm bohren, da zieht die feuchte Luft hinaus.',
        'Mit der Hand die Kante des Eingangs abfahren: Kein Splitter, keine Schraubenspitze.',
        'Die Schrauben ohne Vorbohren ans Brettende setzen. Dort reißt das Holz auf.',
        '',
        [AS, 'Bohrer 3 und 10 mm', 'Schleifpapier'],
        ['24 Schrauben 4 × 45']
      ),
      2,
      (X, T) => {
        const L = je(W, Wa, 'wand', p => NAME[p.bg] || 'Wand', { lager: 'platten' });
        return (reihe(X, L, T, { pruef: 'wasserwaage' }), L);
      },
      { minuten: 45 }
    );
    schritt(
      W,
      'innen',
      2,
      S(
        'Flur und Schlafzimmer',
        'Eine Trennwand hinter den Eingang schrauben, hinten bleibt ein Durchschlupf von 13 cm. So reicht keine Pfote bis ins Nest. Etwas trockenes Laub hineinlegen, den Rest holt der Bewohner selbst.',
        'Vom Eingang aus ist das Nest nicht zu sehen.',
        'Heu oder Watte hineinstopfen. Fäden wickeln sich um die Beine, und Heu schimmelt.',
        '',
        [AS, 'Handschuhe'],
        ['4 Schrauben 4 × 45', '1 Eimer trockenes Laub']
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, Tr, 'trennwand', 'Trennwand'),
          ...je(W, Po, 'polster', 'Trockenes Laub', { lager: 'schuett', mass: null }),
        ];
        return (reihe(X, L, T, { fest: null }), L);
      },
      { minuten: 20 }
    );
    schritt(
      W,
      'deckel',
      2,
      S(
        'Der Deckel mit Dachpappe',
        'Der Deckel liegt nur auf und steht ringsum 3 bis 5 cm über. Dachpappe darauf, die Kanten umschlagen und antackern.',
        'Der Deckel fällt etwas nach hinten ab, der Regen läuft vom Eingang weg.',
        'Den Deckel festschrauben. Im April wird das Haus leer geräumt und ausgebürstet.',
        '',
        ['Tacker', 'Cuttermesser', BAND],
        ['Dachpappe, eine Handbreit größer als der Deckel']
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, De, 'deckel', 'Deckel', { lager: 'platten', mass: schraeg(De, 2) }),
          ...je(W, Pa, 'pappe', 'Dachpappe', { lager: 'platten', mass: schraeg(Pa, 0.2) }),
        ];
        return (reihe(X, L, T, { fest: 'klopfen' }), L);
      },
      { minuten: 20 }
    );
    schritt(
      W,
      'tarnen',
      2,
      S(
        'Laub und Zweige darüber',
        'Grassoden und Laub auf das Dach, drei Äste gegen den Wind quer darüber, ringsum Laub an die Wände. Es dämmt und lässt die Kiste verschwinden.',
        'Aus fünf Schritten Abstand sieht es aus wie ein Laubhaufen mit Tür.',
        'Nachsehen, ob schon jemand schläft. Ein Halm quer in den Eingang verrät es: Liegt er am Morgen woanders, ist das Haus bewohnt.',
        'Von November bis März nicht anheben.',
        ['Rechen', 'Handschuhe'],
        ['1 Korb Laub', '4 Äste']
      ),
      2,
      (X, T) => {
        const L = [
          ...je(W, Lr, 'laub', 'Laub ringsum', { lager: 'schuett', mass: null }),
          ...je(W, Gr, 'gruen', 'Gras und Laub auf dem Dach', { lager: 'schuett', mass: null }),
          ...je(W, Zw, 'zweige', 'Äste gegen den Wind', { lager: 'holz', mass: null }),
        ];
        reihe(X, L, T, { fest: null });
        schauen(X, T, 0.4, o.d / 2);
        return L;
      },
      { minuten: 20, nimmt: alles(W) }
    );
  };
  return BAU;
};
