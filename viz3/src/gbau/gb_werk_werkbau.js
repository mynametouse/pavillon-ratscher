// ===================== v25-werkstatt (23.12.2026): how the workshop is built, step by step – its sides, its gate, the clear sheets, the floor (GBWWERK, pure) =====================
// gbau/gb_werk.js plans posts, beams and roof as those of every open building; what gb_mehr_werkbau.js adds is planned here with its helpers (H: film, griff,
// serie …). Same contract: every part once, nothing in the air, two people for what is heavy.
export const GBWWERK = (() => {
  const SEITE = { v: 'vorn', h: 'hinten', l: 'links', r: 'rechts' },
    N = { v: [0, 1], h: [0, -1], l: [-1, 0], r: [1, 0] },
    ein = v => v.toFixed(1).replace('.', ','),
    m = v => ein(v) + ' m',
    auf = (v, s) => Math.ceil(v / s) * s;
  const S = (titel, was, achten, fehler, sicher, werkzeug, material) => ({
    titel,
    was,
    achten,
    fehler,
    sicher,
    werkzeug,
    material,
  });
  // the sides: frame first, then the skin, windows, gate
  function seiten(W, H) {
    const { film, serie, griff, huelleVon, bahnen, raster } = H,
      { o } = W,
      n = t => N[t.seite];
    const G = [];
    for (const k of ['h', 'l', 'r', 'v']) {
      const L = [];
      for (const [bt, name] of [
        ['Schwelle', 'Schwelle'],
        ['Ortgangriegel', 'Schräger Riegel'],
        ['Stiel', 'Stiel'],
        ['Riegel', 'Riegel'],
      ])
        W.nimm(bt, k).forEach((p, i) => {
          const t = W.teil(`${bt.toLowerCase()}-${k}${i + 1}`, `${name} ${SEITE[k]} ${i + 1}`, [p]);
          t.seite = k;
          L.push(t);
        });
      G.push(...L);
    }
    if (G.length) {
      const X = film(),
        T = W.leute(3),
        st = G.filter(t => t.id.startsWith('stiel')).length;
      serie(X, G, T, { art: 'setzen', pruef: 'wasserwaage', n });
      W.schritt(
        'wandgeruest',
        6,
        S(
          'Wandgerüst stellen',
          `Zwischen den Pfosten liegt unten eine Schwelle auf den Fundamenten, darauf ${st ? `stehen ${st} Stiele 6 × 6 cm im Abstand von höchstens 1,25 m` : 'steht das Gerüst'}, in Brusthöhe verbindet sie ein Riegel. Jede Verbindung bekommt zwei lange Holzschrauben schräg von beiden Seiten.`,
          'Die Stiele stehen lotrecht, die Riegel laufen auf gleicher Höhe durch.',
          'Die Schwelle ohne Abstand auf die Erde legen. Sie zieht Wasser und ist nach drei Wintern morsch.',
          'Lange Hölzer zu zweit anreichen.',
          ['Kappsäge', 'Akkuschrauber', 'Wasserwaage', 'Zollstock'],
          [`${auf(G.length * 0.9, 1)} m Kantholz 6 × 6 cm`, `${auf(G.length * 4, 10)} Holzschrauben 6 × 100`]
        ),
        { setzt: G, nimmt: W.weg('pfostenstuetze'), film: X, minuten: 30 + G.length * 9 }
      );
    }
    // the skin: boards or sheets, cut into pieces one can carry
    for (const [bt, art] of [
      ['Schalung', 'bretter'],
      ['Wandplatte', 'platten'],
    ]) {
      const L = [];
      let m2 = 0;
      for (const k of ['h', 'l', 'r', 'v']) {
        const P = W.nimm(bt, k);
        if (!P.length) continue;
        const h = huelleVon(P),
          lang = k === 'v' || k === 'h',
          [a, b] = lang ? [h[0], h[1]] : [h[2], h[3]],
          breit = (art === 'bretter' ? 0.3 * W.paket : 1.25) * 1;
        m2 += (b - a) * (h[5] - h[4]);
        bahnen(P, lang ? 'x' : 'y', raster(a, b, breit)).forEach((q, i) => {
          if (!q.length) return;
          const t = W.teil(
            `${art === 'bretter' ? 'wandbrett' : 'wandplatte'}-${k}${i + 1}`,
            `${art === 'bretter' ? (W.paket > 1 ? 'Wandbretter' : 'Wandbrett') : 'Holzplatte'} ${SEITE[k]} ${i + 1}`,
            q
          );
          t.seite = k;
          L.push(t);
        });
      }
      if (!L.length) continue;
      const X = film(),
        T = W.leute(3);
      serie(X, L, T, { art: 'setzen', pruef: 'wasserwaage', n });
      const wo = [...new Set(L.map(t => SEITE[t.seite]))].join(', ');
      W.schritt(
        art === 'bretter' ? 'wand-bretter' : 'wand-platten',
        6,
        art === 'bretter'
          ? S(
              'Wände verbrettern',
              `Die Bretter von außen gegen die Riegel schrauben (${wo}). An einer Ecke beginnen, das erste Brett genau lotrecht. ${o.fugen === 'dicht' ? 'Oben reichen sie zwischen den Sparren bis unter das Dach, unten bis kurz über den Kies' : 'Oben folgt die Schnittkante dem Dach, unten bleiben 4 cm Luft zum Boden'}.`,
              'Alle fünf Bretter mit der Wasserwaage prüfen: Aus 2 mm je Brett werden sonst 5 cm an der anderen Ecke.',
              'Die Bretter dicht an dicht pressen. Nasses Holz quillt und wölbt sich dann von der Wand.',
              '',
              ['Akkuschrauber', 'Kappsäge', 'Wasserwaage'],
              [`${auf(m2 * 1.1, 1)} m² Schalbretter`, `${auf(m2 * 18, 50)} Fassadenschrauben 4,5 × 50, Edelstahl`]
            )
          : S(
              'Holzplatten anschrauben',
              `Wetterfest verleimte Platten von 125 cm Breite aufrecht vor die Stiele stellen (${wo}) und alle 15 cm verschrauben. Der Stoß zweier Platten liegt immer auf einem Stiel.`,
              'Zwischen den Platten bleibt ein Spalt von 3 mm, ein Nagel dient als Abstandshalter.',
              'Die Schnittkanten roh lassen. Dort zieht die Platte Wasser: zweimal streichen.',
              'Platten nur zu zweit und nicht bei Wind tragen.',
              ['Akkuschrauber', 'Handkreissäge', 'Pinsel'],
              [`${auf(m2 / 3.1, 1)} Platten 250 × 125 cm, 15 mm`, 'Kantenschutz']
            ),
        { setzt: L, film: X, minuten: 30 + L.length * (art === 'bretter' ? 7 : 15) }
      );
    }
    const Fe = [];
    for (const k of ['h', 'l', 'r', 'v']) {
      const R = W.nimm('Fensterrahmen', k),
        G2 = W.nimm('Fensterscheibe', k);
      if (!R.length && !G2.length) continue;
      const t = W.teil('fensterband-' + k, 'Fensterrahmen ' + SEITE[k], R);
      t.seite = k;
      Fe.push(t);
      if (G2.length) {
        const h = huelleVon(G2),
          lang = k === 'v' || k === 'h',
          [a, b] = lang ? [h[0], h[1]] : [h[2], h[3]];
        bahnen(G2, lang ? 'x' : 'y', raster(a, b, 0.9)).forEach((q, i) => {
          if (!q.length) return;
          const g = W.teil(`scheibe-${k}${i + 1}`, `Scheibe ${SEITE[k]} ${i + 1}`, q, { lager: 'glas' });
          g.seite = k;
          Fe.push(g);
        });
      }
    }
    if (Fe.length) {
      const X = film(),
        T = W.leute(2);
      serie(X, Fe, T, { art: 'setzen', pruef: 'wasserwaage', n });
      W.schritt(
        'fensterband',
        6,
        S(
          'Fensterband einsetzen',
          'Den Rahmen in die Öffnung stellen, ausrichten und verschrauben. Die Scheiben von außen in ein Bett aus Dichtband legen und mit Glasleisten halten.',
          'Der Rahmen ist im Winkel, wenn beide Diagonalen gleich lang sind.',
          'Die Scheiben stramm einpassen. Ringsum gehören 5 mm Luft, sonst springt das Glas im Winter.',
          'Scheiben mit Handschuhen tragen, Kanten nie auf Stein abstellen.',
          ['Akkuschrauber', 'Wasserwaage', 'Zollstock', 'Glassauger'],
          ['Dichtband', 'Glasleisten']
        ),
        { setzt: Fe, film: X, minuten: 45 + Fe.length * 20 }
      );
    }
    // the gates: a rail each, then the leaf
    const Tore = [],
      X = film(),
      T = W.leute(3);
    for (const k of ['v', 'h']) {
      const R = W.nimm('Laufschiene', k),
        d = (W.B.doors || []).find(q => q.key === 'tor-' + k);
      if (!R.length || !d) continue;
      const r = W.teil('laufschiene-' + k, 'Laufschiene ' + SEITE[k], R, { kg: 5.4 * d.w + 4, mass: null }),
        blatt = W.teil(
          'tuer-' + d.key,
          'Torflügel ' + SEITE[k],
          [
            {
              t: 'box',
              m: o.wand === 'deckel' ? 'fassV' : 'fassH',
              a: [d.x, d.x + d.w, d.y - 0.012, d.y + 0.012, d.z0, d.z1],
              g: 'z',
              ph: 6,
            },
          ],
          {
            tuer: d.key,
            kg: d.w * (d.z1 - d.z0) * 16,
            mass: [6, Math.round(d.w * 100), Math.round((d.z1 - d.z0) * 100)],
            lager: 'bretter',
          }
        );
      r.seite = blatt.seite = k;
      serie(X, [r, blatt], T, { art: 'setzen', pruef: 'wasserwaage', n: N[k] });
      X.mal(griff(T[0], 'schauen', [d.x + d.w / 2, d.y, 1.2], N[k]));
      Tore.push({ d, r, blatt });
    }
    if (!Tore.length) return void dicht(W, H);
    const { d, blatt } = Tore[0],
      zwei = Tore.length > 1;
    W.schritt(
      'schiebetor',
      6,
      S(
        zwei ? 'Schiebetore einhängen' : 'Schiebetor einhängen',
        `Die Laufschiene über der Öffnung und dem Feld daneben waagerecht an den Balken schrauben, alle 60 cm ein Halter. Das Tor (${m(d.w)} breit, rund ${Math.round(blatt.kg)} kg) liegend zusammenbauen, mit den Rollen einhängen, unten eine Führung setzen.${zwei ? ' Hinten genauso.' : ''}`,
        'Das Tor bleibt in jeder Stellung stehen und schleift nirgends.',
        'Die Endanschläge vergessen. Beim ersten kräftigen Stoß läuft das Tor aus der Schiene.',
        'Zu dritt einhängen: zwei heben, einer führt die Rollen. Finger weg von der Schiene.',
        ['Akkuschrauber', 'Bohrmaschine', 'Wasserwaage', 'Ringschlüssel'],
        [
          `${m(Tore.reduce((q, e) => q + e.d.w * 2, 0))} Laufschiene mit Haltern`,
          `${Tore.length * 2} Rollenböcke`,
          `${Tore.length * 2} Endanschläge`,
          'Bodenführung',
        ]
      ),
      { setzt: Tore.flatMap(e => [e.r, e.blatt]), film: X, minuten: 150 * Tore.length }
    );
    dicht(W, H);
  }
  // v51: what keeps the warmth in: the base sheet, the brushes, the frame of the way through
  function dicht(W, H) {
    const { film, serie } = H,
      L = [];
    for (const k of ['h', 'l', 'r', 'v'])
      for (const [bt, name] of [
        ['Anschlussbrett', 'Rahmen am Durchgang'],
        ['Sockelblech', 'Sockelblech'],
        ['Dichtleiste', 'Dichtleiste'],
      ]) {
        const P = W.nimm(bt, k);
        if (!P.length) continue;
        const t = W.teil(`${bt.toLowerCase()}-${k}`, `${name} ${SEITE[k]}`, P);
        t.seite = k;
        L.push(t);
      }
    if (!L.length) return;
    const X = film(),
      durch = L.some(t => t.id.startsWith('anschlussbrett'));
    serie(X, L, W.leute(2), { art: 'setzen', pruef: 'wasserwaage', n: t => N[t.seite] });
    W.schritt(
      'dicht',
      6,
      S(
        'Dicht machen',
        `Das Sockelblech vor den Fuß der Bretter schrauben, unten steckt es 5 cm im Kies.${durch ? ' Den Rahmen des Durchgangs bis an die Garage führen, ringsum ein Gummiband, oben ein Blech gegen den Regen.' : ''} Bürstenleisten schließen die Spalten am Tor.`,
        'Mit einer Kerze an den Fugen entlanggehen. Die Flamme steht still.',
        'Alles zukleben und die Absaugung vergessen. Ohne Filter im Raum zieht sie die warme Luft nach draußen.',
        'Ein Ofen braucht Luft: Bei dichten Wänden bekommt er eine eigene Zuluft von draußen.',
        ['Akkuschrauber', 'Blechschere', 'Cuttermesser'],
        ['Zinkblech 14 cm hoch', 'Bürstenleisten', 'Gummiband, selbstklebend']
      ),
      { setzt: L, film: X, minuten: 60 + L.length * 15 }
    );
  }
  // clear sheets on battens, in the fields the boards leave open
  function licht(W, H) {
    const { film, serie, huelleVon, bahnen, raster } = H,
      La = W.nimm('Dachlatte'),
      Li = W.nimm('Lichtplatte');
    if (!La.length && !Li.length) return;
    const X = film(),
      T = W.leute(3),
      L = La.map((p, i) => W.teil('dachlatte-' + (i + 1), 'Dachlatte ' + (i + 1), [p], { lager: 'holz' }));
    let m2 = 0;
    const laengs = Li.length && Li[0].ax === 'x',
      P = [];
    for (const p of Li) {
      const h = huelleVon([p]),
        [a, b] = laengs ? [h[0], h[1]] : [h[2], h[3]];
      m2 += (b - a) * (laengs ? h[3] - h[2] : h[1] - h[0]);
      bahnen([p], laengs ? 'x' : 'y', raster(a, b, 0.9)).forEach(q => P.push(q));
    }
    const S2 = P.map((q, i) => W.teil('lichtplatte-' + (i + 1), 'Lichtplatte ' + (i + 1), q, { lager: 'platten' }));
    serie(X, [...L, ...S2], T, { pruef: 'schauen', n: laengs ? [0, 1] : [1, 0] });
    W.schritt(
      'lichtplatten',
      5,
      S(
        'Lichtplatten auflegen',
        `In den hellen Feldern liegen statt der Bretter schmale Latten quer über den Sparren. Darauf kommen ${P.length === 1 ? 'eine Lichtplatte' : P.length + ' Lichtplatten'}, zusammen ${Math.ceil(m2)} m². Die Löcher 4 mm größer bohren als die Schrauben, auf dem Wellenberg schrauben.`,
        'Die Schrauben sitzen handfest, die Platte lässt sich noch einen Hauch bewegen.',
        'Die Schrauben fest anziehen. Kunststoff dehnt sich in der Sonne und reißt am Loch.',
        'Nie auf die Lichtplatten treten – sie tragen niemanden. Immer von der Leiter oder einem Brett aus arbeiten.',
        ['Akkuschrauber', 'Stufenbohrer', 'Leiter'],
        [`${Math.ceil(m2 * 1.15)} m² Lichtplatten`, `${auf(m2 * 6, 10)} Schrauben mit Dichtscheibe`]
      ),
      { setzt: [...L, ...S2], nimmt: W.weg('latte'), film: X, minuten: 30 + (L.length + S2.length) * 8 }
    );
  }
  // slabs or a poured floor on the gravel
  function boden(W, H) {
    const { film, serie, griff, huelleVon, bahnen, raster, mitte } = H,
      P = W.nimm('Gehwegplatte');
    if (P.length) {
      const h = huelleVon(P),
        m2 = (h[1] - h[0]) * (h[3] - h[2]),
        X = film(),
        T = W.leute(3),
        L = bahnen(P, 'y', raster(h[2], h[3], Math.max(0.5, (h[3] - h[2]) / 8))).map((q, i) =>
          W.teil('platten-' + (i + 1), 'Reihe Gehwegplatten ' + (i + 1), q, { mass: [50, 50, 4] })
        );
      serie(X, L, T, { fest: 'klopfen', pruef: 'wasserwaage', n: [0, 1] });
      W.schritt(
        'plattenboden',
        7,
        S(
          'Gehwegplatten verlegen',
          `Auf den Kies 3 cm Splitt abziehen und ${Math.ceil(m2 * 4)} Platten 50 × 50 cm in Reihen verlegen, hinten beginnen. Jede Platte mit dem Gummihammer auf die Höhe der Nachbarin klopfen, zum Tor hin 1 cm Gefälle je Meter.`,
          'Eine Murmel rollt langsam nach vorn und bleibt in keiner Fuge liegen.',
          'Auf dem abgezogenen Splitt herumlaufen. Jeder Tritt wird später eine wackelnde Platte.',
          'Eine Platte wiegt 24 kg: aus den Knien heben, zu zweit reichen.',
          ['Abziehlatte', 'Gummihammer', 'Wasserwaage', 'Knieschoner'],
          [`${Math.ceil(m2 * 4.2)} Gehwegplatten 50 × 50 × 5 cm`, `${Math.ceil(m2 * 0.055)} t Splitt 2/5`]
        ),
        { setzt: L, film: X, minuten: 40 + m2 * 14 }
      );
    }
    const Q = W.nimm('Bodenplatte');
    if (Q.length) {
      const h = huelleVon(Q),
        m2 = (h[1] - h[0]) * (h[3] - h[2]),
        c = mitte(h),
        X = film(),
        T = W.leute(4),
        t = W.teil('bodenplatte', 'Betonboden', Q, { mass: null, lager: 'schuett' });
      X.mal(
        griff(T[0], 'giessen', [h[0] + 0.6, c[1], 0], [0, 1], {
          teil: t.id,
          mit: T[1],
          an2: [h[0] + 1.2, c[1], 0],
          n2: [0, 1],
        }),
        griff(T[2], 'schaufeln', [h[1] - 0.8, c[1], 0], [0, 1])
      );
      X.mal(
        griff(T[2], 'abziehen', [c[0], h[3] - 0.2, 0], [0, 1]),
        griff(T[3], 'wasserwaage', [h[1] - 0.4, h[3] - 0.2, 0], [0, 1])
      );
      W.schritt(
        'betonboden',
        7,
        S(
          'Betonboden gießen',
          `Schotter 15 cm hoch einbauen und abrütteln, Folie und Baustahlmatte auslegen, die Matte mit Stahlbügeln an die Fundamente binden. Dann ${ein(m2 * 0.12)} m³ Beton 12 cm dick einbringen, mit der Latte abziehen und glätten. Zum Tor hin 1 cm Gefälle je Meter.`,
          'Die Matte steckt ganz im Beton und hängt an den Bügeln der Fundamente: So hält die Platte die Werkstatt auch im Sturm.',
          'Den Beton in der Sonne trocknen lassen. Eine Woche abdecken und feucht halten, sonst reißt er.',
          'Frischer Beton verätzt die Haut: Gummistiefel und Handschuhe.',
          ['Rüttelplatte', 'Schubkarre', 'Abziehlatte', 'Glättkelle'],
          [
            `${ein(m2 * 0.12)} m³ Beton C25/30`,
            `${Math.ceil(m2 * 1.15)} m² Baustahlmatte`,
            `${Math.ceil(m2 * 0.3)} t Schotter`,
          ]
        ),
        { setzt: [t], film: X, minuten: 90 + m2 * 16, warten: 7 * 24 * 60 }
      );
    }
  }
  return { seiten, licht, boden };
})();
