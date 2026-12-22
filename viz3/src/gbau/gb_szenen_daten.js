// ===================== natur-szenen: the recipes of the ready-made corners (GBSZDATEN, pure) =====================
// Falko, 23.12.2026: „schöne Dekorationen in der Nacht, also auch Beleuchtung … Blumensträuße … stimmungsvolle Kerzen, stimmungsvolle Lichter, alles was sozusagen
// gemütlich macht … die Seele baumeln lassen“. One recipe per corner; gb_szenen.js lays it out and fits it into the garden.
//   id, name, kurz (one line), gut (what it is good for), gruppe
//   sucht   where it turns by itself: 'morgen' | 'abend' | 'sued' | 'blick' | 'bach' | 'wand' | 'baum' | 'sterne'
//   tief    (wand) how far its middle stands from the wall         feuer: an open fire – not close to a house      nah: 0 … 1 how much it likes a house near
//   baue(K) sets it with the kit of gb_szenen.js. The corner's frame: x to the right, y ahead (where one looks), w a turn clockwise or the point looked at.
// Every thing is named with what may stand in for it (['feuerkorb', 'feuerschale']): what another branch brings is used as soon as it is there.
// Nothing stands in a row: places are given as a hand would set them, the kit's chance (K.r) moves them a little with every mixture.
export const GBSZDATEN = (() => {
  const { sin, PI } = Math,
    r2 = v => Math.round(v * 100) / 100,
    r2p = P => P.map(p => [r2(p[0]), r2(p[1])]);
  const GRUPPEN = [
    ['feuer', 'Am Feuer und bei Licht'],
    ['ruhe', 'Zum Ausruhen'],
    ['tisch', 'Am Tisch'],
    ['garten', 'Blühend und nützlich'],
    ['spiel', 'Für Kinder und Hände'],
  ];
  // things that light the evening, each with what stands in for it
  const L_HAKEN = ['laterne-haken', 'laterne'],
    L_DREI = ['laternen-gruppe', 'laterne'],
    L_GLAS = ['glaeser-licht', 'sturmlaterne'],
    L_KETTE = ['lichterkette-pfosten'],
    SESSEL = ['lehnsessel', 'schaukelstuhl'],
    STAMM = ['stammbank', 'bank'],
    DECKE = ['sz-wolldecke'],
    FELL = ['sz-schaffell'],
    KISSEN = ['sz-kissen'],
    STUHL = ['bauernstuhl', 'holzstuhl'];
  // a crescent: from angle a0 to a1 (clockwise from ahead) between the radii ri and ra about (mx, my), its edge swinging
  function sichel(K, ri, ra, a0, a1, mx = 0, my = 0) {
    const n = Math.max(3, Math.round((a1 - a0) / 32)),
      P = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        r = ri + (ra - ri) * Math.max(0.16, Math.pow(sin(t * PI), 0.45)) * K.r(0.88, 1.04);
      P.push(K.ring(a0 + (a1 - a0) * t, r, mx, my));
    }
    for (let i = n; i >= 0; i--) P.push(K.ring(a0 + ((a1 - a0) * i) / n, ri * K.r(0.97, 1.03), mx, my));
    return r2p(P);
  }
  // the smooth line of a way's points (a short Catmull–Rom, as gb_form.js draws it) – for what stands beside it
  function kurve(P) {
    const out = [];
    for (let i = 0; i + 1 < P.length; i++) {
      const a = P[Math.max(0, i - 1)],
        b = P[i],
        c = P[i + 1],
        d = P[Math.min(P.length - 1, i + 2)];
      for (let k = 0; k < 8; k++) {
        const t = k / 8,
          t2 = t * t,
          t3 = t2 * t,
          f = q =>
            0.5 *
            (2 * b[q] +
              (c[q] - a[q]) * t +
              (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 +
              (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
        out.push([f(0), f(1)]);
      }
    }
    out.push(P[P.length - 1].slice());
    return out;
  }
  // beside a way: the point a share t along the points P, d metres to its left (negative: right), and the heading of the way there
  function neben(P, t, d) {
    const L = [0];
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const s = t * L[L.length - 1];
    let i = 1;
    while (i < P.length - 1 && L[i] < s) i++;
    const f = (s - L[i - 1]) / (L[i] - L[i - 1] || 1),
      dx = P[i][0] - P[i - 1][0],
      dy = P[i][1] - P[i - 1][1],
      l = Math.hypot(dx, dy) || 1;
    return {
      x: P[i - 1][0] + dx * f - (dy / l) * d,
      y: P[i - 1][1] + dy * f + (dx / l) * d,
      w: (Math.atan2(dx, dy) * 180) / PI,
    };
  }
  // plants strewn about: n of the kinds, on a ring or a crescent, never two at the same step
  function streu(K, arten, n, r0, r1, a0, a1, mx = 0, my = 0) {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * (i + K.r(0.2, 0.8))) / n,
        p = K.ring(a, K.r(r0, r1), mx, my);
      K.pflanze(arten[(i + Math.floor(K.R() * 2)) % arten.length], p[0], p[1]);
    }
  }

  const SZENEN = [
    // ================================================================ fire and light ================================================================
    {
      id: 'feuerplatz',
      name: 'Feuerplatz mit Baumstämmen',
      kurz: 'Stämme, Decken und ein Feuer in der Mitte',
      gut: 'Für lange Abende: Stockbrot, Geschichten, warme Füße und einen kühlen Rücken unter der Wolldecke.',
      gruppe: 'feuer',
      sucht: 'blick',
      feuer: true,
      nah: 0.5,
      baue(K) {
        const R0 = K.gr(1.7, 1.85, 2.15);
        K.platz(
          0,
          -0.1,
          K.gr(4.6, 5.3, 6.6),
          K.gr(4.3, 4.9, 6),
          K.eins(['mulch', 'kies', 'mulch']),
          'weich',
          K.r(-20, 20)
        );
        K.stell(['sz-lagerfeuer', 'feuerkorb', 'feuerschale'], 0, 0, K.r(0, 90), { kern: true });
        // seats in a loose horseshoe, open towards the view
        const s = (ids, a, r, q) => {
          const p = K.ring(a + K.r(-5, 5), r + K.r(-0.06, 0.1));
          return K.stell(ids, p[0], p[1], [0, 0], q);
        };
        s(STAMM, 196, R0 + 0.05, { kern: true, auf: [[DECKE, K.r(0.35, 0.55), 0, K.r(-14, 14), 'sitz']] });
        s(STAMM, 112, R0 + 0.1, { auf: [[FELL, -0.35, 0, K.r(-8, 8), 'sitz']] });
        if (K.g > 0) s(SESSEL, 268, R0 + 0.12, { auf: [[FELL, 0, 0.02, K.r(-6, 6), 'sitz']] });
        if (K.g > 1) {
          s(['strohsofa', 'bank'], 312, R0 + 0.55, {});
          s(SESSEL, 58, R0 + 0.4, { auf: [[DECKE, 0.05, 0.05, 20, 'sitz']] });
        }
        const e = (ids, a, r, w = K.r(0, 360), q) => {
          const p = K.ring(a, r);
          return K.stell(ids, p[0], p[1], w, q);
        };
        e(['sitzkloetze', 'hocker'], K.gr(262, 232, 238), R0 + K.gr(0.1, 0.55, 0.5), [0, 0]);
        e(['holzkiste'], 154, R0 + 0.62, K.r(-30, 60));
        e(['sz-hackklotz', 'schemel'], K.gr(60, 66, 88), R0 + 0.95, K.r(0, 360));
        e(L_DREI, 170, R0 + 0.55, K.r(-40, 40));
        e(L_GLAS, 232, R0 - 0.75, 0);
        if (K.g > 0) e(L_HAKEN, 292, R0 + 1.35, K.r(0, 360));
        // a warm back: a soft bed behind the logs
        if (K.g > 0) K.beet(sichel(K, R0 + 1.25, R0 + 2.5, 138, 246), K.eins(['praerie', 'stauden']));
      },
    },
    {
      id: 'laternenweg',
      name: 'Laternenweg',
      kurz: 'Ein Kiesweg im Bogen, Laternen im Gras',
      gut: 'Führt abends sicher durch den Garten – jede Laterne zeigt nur bis zur nächsten.',
      gruppe: 'feuer',
      sucht: 'blick',
      baue(K) {
        const l = K.gr(3.6, 5.4, 8),
          a = K.gr(0.75, 1.15, 1.6) * (K.oft(0.5) ? 1 : -1),
          P = r2p([
            [-0.5 * a, -l],
            [0.75 * a, -l * 0.52],
            [K.r(-0.25, 0.25), 0],
            [-0.8 * a, l * 0.5],
            [0.45 * a, l],
          ]),
          b = K.r(1.05, 1.25);
        K.weg(P, r2(b), K.eins(['kies', 'kies', 'splitt']), 'weich', { kern: true });
        // lanterns now left, now right, never two at the same distance
        const n = K.gr(4, 6, 9),
          F = kurve(P);
        let seite = K.oft(0.5) ? 1 : -1;
        for (let i = 0; i < n; i++) {
          const t = Math.min(0.97, Math.max(0.03, (i + 0.5 + K.r(-0.18, 0.18)) / n)),
            q = neben(F, t, seite * (b / 2 + K.r(0.3, 0.62)));
          K.stell(
            i % 4 === 2 ? ['leuchtkugeln', 'laterne'] : L_HAKEN,
            q.x,
            q.y,
            q.w + (seite > 0 ? 90 : 270) + K.r(-30, 30)
          );
          seite = K.oft(0.8) ? -seite : seite;
        }
        const q = neben(F, 0.02, -(b / 2 + 0.55));
        K.stell(L_DREI, q.x, q.y, q.w + 250);
        // small beds in the inside of its bends
        for (const [t, s] of K.gr(
          [[0.26, 1]],
          [
            [0.24, 1],
            [0.76, -1],
          ],
          [
            [0.24, 1],
            [0.5, -1],
            [0.77, -1],
          ]
        )) {
          const m = neben(F, t, s * Math.sign(-a) * (b / 2 + 1.25));
          K.beet(K.rund(m.x, m.y, K.r(2.6, 3.4), K.r(1.3, 1.7), m.w + 90), K.eins(['stauden', 'praerie']));
        }
        for (let i = 0; i < K.gr(2, 4, 6); i++) {
          const v = neben(F, K.r(0.1, 0.9), (K.oft(0.5) ? 1 : -1) * (b / 2 + K.r(0.25, 0.4)));
          K.pflanze(K.eins(['lavendel', 'schafgarbe', 'akelei']), v.x, v.y);
        }
      },
    },
    {
      id: 'kerzentisch',
      name: 'Kerzentisch für zwei',
      kurz: 'Kleiner Tisch, viele Kerzen, eine Lichterkette',
      gut: 'Für den Abend zu zweit: Wein, Kerzen und die Lichterkette, die von selbst angeht, wenn es dämmert.',
      gruppe: 'feuer',
      sucht: 'abend',
      baue(K) {
        K.platz(
          0,
          -0.1,
          K.gr(2.9, 3.3, 3.9),
          K.gr(2.5, 2.9, 3.4),
          K.eins(['platten', 'splitt', 'platten']),
          'weich',
          K.r(-12, 12)
        );
        K.stell(['tisch-rund'], 0, 0, K.r(-10, 10), {
          kern: true,
          auf: [
            [['sz-strauss-rosen', 'vase'], K.r(-0.04, 0.05), 0.12, K.r(0, 360)],
            [['kerze'], -0.16, 0.02, 0],
            [['kerze'], 0.15, 0.05, 40],
            [['sz-wein', 'becher'], 0.03, -0.17, K.r(-20, 20)],
          ],
        });
        K.stell(STUHL, -0.72, -0.3, [0, 0.25], { kern: true, auf: [[KISSEN, 0, 0.02, 0, 'sitz']] });
        K.stell(STUHL, 0.7, -0.34, [0, 0.22], { kern: true, auf: [[KISSEN, 0, 0.02, 8, 'sitz']] });
        if (K.g > 0) K.stell(L_KETTE, K.r(-0.2, 0.2), -1.65, K.r(-7, 7));
        if (K.g > 1) K.stell(L_KETTE, -2.35, 0.2, 90 + K.r(-9, 9));
        K.stell(L_DREI, 1.12, 0.62, K.r(-30, 30));
        K.stell(L_GLAS, -1.08, 0.55, 0);
        K.stell(L_GLAS, K.r(0.25, 0.5), 1.12, 90);
        if (K.g > 0) K.stell(L_GLAS, -1.3, -0.6, 40);
        K.stell(['fasshortensie', 'lorbeer'], -1.55, -1.0, 0);
        if (K.g > 0) K.stell(['terrakotta-gruppe', 'lorbeer'], 1.62, -0.92, K.r(-25, 10));
        if (K.g > 1) K.stell(L_HAKEN, 1.9, 0.9, 30);
        K.pflanze('hundsrose', K.r(-0.5, 0.5), -2.9);
        if (K.g > 0) {
          K.pflanze('lavendel', 2.05, 0.1);
          K.pflanze('lavendel', 1.9, 0.45);
        }
      },
    },
    {
      id: 'winter',
      name: 'Wintergemütlichkeit',
      kurz: 'Felle, Feuerkorb und ein Lichterbaum',
      gut: 'Auch bei Frost draußen sitzen: Glut an den Knien, Fell im Rücken, etwas Heißes in der Hand.',
      gruppe: 'feuer',
      sucht: 'blick',
      feuer: true,
      nah: 1,
      baue(K) {
        K.platz(
          0,
          0,
          K.gr(3.6, 4.4, 5.2),
          K.gr(3.2, 3.8, 4.4),
          K.eins(['splitt', 'platten', 'kies']),
          'weich',
          K.r(-15, 15)
        );
        K.stell(['feuerkorb', 'feuerschale'], 0.05, 0.35, K.r(0, 60), { kern: true });
        K.stell(SESSEL, -0.95, -1.02, [0.1, 0.6], { kern: true, auf: [[FELL, 0, 0.02, 0, 'sitz']] });
        K.stell(SESSEL, 0.98, -0.95, [0, 0.6], { kern: true, auf: [[FELL, 0, 0.02, 0, 'sitz']] });
        K.stell(['sz-klotz', 'hocker'], 0.02, -1.28, 0, { auf: [[['becher'], 0, 0, K.r(0, 180)]] });
        if (K.g > 0) K.stell(STAMM, -1.75, 0.55, [0, 0.4], { auf: [[FELL, 0.1, 0, 5, 'sitz']] });
        if (K.g > 1) K.stell(STAMM, 1.95, 0.75, [0, 0.4], { auf: [[DECKE, -0.2, 0, -8, 'sitz']] });
        K.stell(['holzkiste'], 1.72, -0.2, K.r(-20, 20));
        K.stell(['sz-lichterbaum', 'lorbeer'], -1.95, -1.35, 0);
        if (K.g > 0) K.stell(['sz-lichterbaum', 'lorbeer'], 2.1, -1.55, 90);
        K.stell(L_DREI, 0.55, -1.98, K.r(-20, 20));
        K.stell(L_GLAS, -0.62, 1.15, 0);
        if (K.g > 0) K.stell(['schwedenfeuer', 'laterne'], 1.5, 1.7, K.r(0, 90));
        if (K.g > 1) K.stell(L_HAKEN, -2.4, 1.6, 0);
        K.pflanze('eibe', -3.1, -2.0);
        if (K.g > 0) K.pflanze('eibe', 3.2, -2.5);
      },
    },
    {
      id: 'sterne',
      name: 'Sternguckerplatz',
      kurz: 'Zwei Liegen und ein Fernrohr in der hohen Wiese',
      gut: 'Auf dem Rücken liegen und schauen: im August die Sternschnuppen, im Winter Orion. Rotes Licht blendet nicht.',
      gruppe: 'feuer',
      sucht: 'sterne',
      nah: 0,
      baue(K) {
        K.wiese(sichel(K, K.gr(2.2, 2.6, 3), K.gr(3.7, 4.6, 5.8), 40, 320), 'hoch');
        K.stell(['sonnenliege', 'liegestuhl'], -0.62, -0.15, K.r(-10, -3), {
          kern: true,
          auf: [[DECKE, 0, 0.35, 0, 'sitz']],
        });
        K.stell(['sonnenliege', 'liegestuhl'], 0.55, -0.05, K.r(4, 12), { kern: true });
        K.stell(['sz-fernrohr'], 1.62, 0.5, K.r(-20, 20));
        K.stell(['hocker'], -1.45, -0.35, 0, {
          auf: [
            [['sz-rotlicht', 'sturmlaterne'], -0.08, 0.05, 0],
            [['becher'], 0.06, -0.08, 30],
          ],
        });
        if (K.g > 0) K.stell(['sz-picknickdecke', 'teppich'], -0.1, 1.75, K.r(-12, 12));
        if (K.g > 1) K.stell(['klapphocker'], 1.9, -0.75, [1.6, 0.5]);
        K.weg(
          r2p([
            [0.3, 2.9],
            [0.7, 3.9],
            [0.2, K.gr(4.8, 5.4, 6.6)],
          ]),
          1.0,
          'gras'
        );
      },
    },
    // ================================================================ rest ================================================================
    {
      id: 'leseecke',
      name: 'Leseecke unter dem Apfelbaum',
      kurz: 'Ein Sessel, ein Buch, Halbschatten',
      gut: 'Für den Nachmittag mit Buch: der Stamm im Rücken, Tee in Reichweite, Licht wie durch ein Sieb.',
      gruppe: 'ruhe',
      sucht: 'baum',
      baue(K) {
        K.pflanze('apfel-rebella', 0, 0);
        const sitz = (x, y, w, q) => K.stell(SESSEL, x, y, w, q);
        if (K.g > 1) K.stell(['baumbank'], 0, 0, K.r(-15, 15), { um: true });
        const v = K.gr(0, 0, 0.75);
        sitz(K.gr(-0.1, -0.72, -0.8), 1.28 + v, K.r(-9, -2), {
          kern: true,
          auf: [[DECKE, 0.05, 0, K.r(-12, 12), 'sitz']],
        });
        if (K.g > 0) sitz(0.92, 1.36 + v, K.r(6, 16), { auf: [[KISSEN, 0, 0.02, 0, 'sitz']] });
        K.stell(['beistelltisch', 'hocker'], K.gr(0.78, 0.08, 0.05), 1.42 + v, K.r(-15, 15), {
          auf: [
            [['sz-buch', 'schale'], -0.1, 0.03, K.r(-25, 25)],
            [['becher'], 0.12, -0.08, K.r(0, 180)],
          ],
        });
        K.stell(['korb'], K.gr(-0.85, -1.5, -1.6), 1.12 + v, 10);
        K.stell(L_HAKEN, K.gr(1.45, 1.75, 1.9), 0.95 + v, K.r(-30, 30));
        if (K.g > 0) K.stell(L_GLAS, -1.35, 1.95 + v, 0);
        // stepping stones lead to it, spring flowers and wild strawberries round the trunk
        K.weg(
          r2p([
            [K.r(0.2, 0.5), 2.4 + v],
            [K.r(0.9, 1.3), 3.7 + v],
            [K.r(0.4, 0.9), K.gr(4.6, 5.6, 7) + v],
          ]),
          0.5,
          'tritt'
        );
        streu(K, ['narzisse', 'walderdbeere', 'akelei', 'waldmeister'], K.gr(7, 11, 16), 0.75, 1.75, 115, 250);
      },
    },
    {
      id: 'haengematte',
      name: 'Hängematten-Hain',
      kurz: 'Eine Hängematte zwischen jungen Bäumen',
      gut: 'Die Seele baumeln lassen: Blätter über dir, Gräser neben dir, und niemand findet dich gleich.',
      gruppe: 'ruhe',
      sucht: 'blick',
      nah: 0.2,
      baue(K) {
        K.stell(['haengematte'], 0, 0, K.r(-12, 12), { kern: true });
        K.stell(['hocker'], K.r(0.5, 0.9), 1.05, K.r(0, 40), {
          auf: [
            [['sz-buch', 'schale'], -0.05, 0.02, K.r(-30, 30)],
            [['becher'], 0.1, -0.12, 0],
          ],
        });
        K.stell(L_HAKEN, -2.05, 0.75, 20);
        if (K.g > 0) K.stell(['leuchtkugeln', 'laterne'], 1.95, -0.95, K.r(0, 90));
        if (K.g > 1) K.stell(['haengesessel', 'liegestuhl'], 2.6, 1.35, [0.2, 0.6]);
        // tall grass on two sides, a mown way in
        K.wiese(sichel(K, 2.0, K.gr(3.3, 4.2, 5.4), 118, 262), 'hoch');
        if (K.g > 0) K.wiese(sichel(K, 2.7, 4.4, 296, 344), 'margerite');
        K.weg(
          r2p([
            [0.7, 1.7],
            [1.4, 3.1],
            [0.8, K.gr(4.2, 5.2, 6.8)],
          ]),
          1.0,
          'gras'
        );
        // the grove
        const B = ['felsenbirne', 'eberesche', 'vogelkirsche', 'felsenbirne', 'kornelkirsche', 'mispel'],
          n = K.gr(3, 4, 6);
        for (let i = 0; i < n; i++) {
          const p = K.ring(105 + (170 * (i + K.r(0.25, 0.75))) / n, K.gr(2.7, 3.2, 3.8) + K.r(-0.25, 0.6));
          K.pflanze(B[(i + K.k) % B.length], p[0], p[1]);
        }
      },
    },
    {
      id: 'abendbank',
      name: 'Bank für den Sonnenuntergang',
      kurz: 'Eine Bank, Lavendel und der Westen',
      gut: 'Der Platz für die letzte halbe Stunde des Tages, zu zweit und mit einem Glas in der Hand.',
      gruppe: 'ruhe',
      sucht: 'abend',
      baue(K) {
        K.platz(
          0,
          0.35,
          K.gr(2.6, 3.1, 3.8),
          K.gr(1.7, 2, 2.4),
          K.eins(['splitt', 'platten', 'kies']),
          'weich',
          K.r(-10, 10)
        );
        K.bau(['gartenbank'], 0, -0.25, K.r(-6, 6), { w: K.gr(1.4, 1.8, 2.4) }, { kern: true });
        K.stell(['sz-klotz', 'hocker'], K.gr(1.05, 1.28, 1.6), 0.02, 0, {
          auf: [[['sz-wein', 'becher'], 0, 0, K.r(-30, 30)]],
        });
        K.stell(L_HAKEN, K.gr(-1.15, -1.45, -1.85), 0.25, 0);
        if (K.g > 0) K.stell(['fasshortensie', 'lorbeer'], -1.75, -0.75, 0);
        if (K.g > 1) K.stell(['sz-lagerfeuer', 'feuerschale'], 0.15, 2.1, 0);
        K.beet(sichel(K, K.gr(1.2, 1.4, 1.75), K.gr(2.1, 2.7, 3.3), 118, 244, 0, -0.1), 'stauden');
        for (const [x, y] of [
          [1.55, 0.75],
          [1.75, 0.45],
          [-1.6, 0.85],
          [-1.85, 0.55],
          [1.9, 0.9],
        ].slice(0, K.gr(2, 4, 5)))
          K.pflanze('lavendel', x + K.gr(-0.2, 0, 0.35) * Math.sign(x) + K.r(-0.07, 0.07), y + K.r(-0.08, 0.08));
        K.weg(
          r2p([
            [0.2, 1.4],
            [0.8, 2.6],
            [0.3, K.gr(3.3, 4, 5.2)],
          ]),
          0.5,
          'tritt'
        );
      },
    },
    {
      id: 'bachbank',
      name: 'Bank am Bach',
      kurz: 'Ein halber Stamm, flache Steine, Wasser vor den Füßen',
      gut: 'Dem Bach zuhören: am Morgen mit Kaffee, im Hochsommer mit den Füßen im Wasser.',
      gruppe: 'ruhe',
      sucht: 'bach',
      nah: 0,
      baue(K) {
        K.stell(STAMM, 0, -0.2, K.r(-8, 8), { kern: true, auf: [[DECKE, 0.45, 0, 10, 'sitz']] });
        K.stell(['steinbank', 'hocker'], K.gr(1.75, 1.95, 2.2), 0.45, [0.3, 1.6]);
        K.stell(L_HAKEN, -1.35, 0.15, 0);
        K.stell(L_GLAS, 0.62, 0.62, 0);
        if (K.g > 0) K.stell(['leuchtkugeln', 'laterne'], -1.85, 0.95, 30);
        if (K.g > 1) K.stell(['wasserschale', 'holzbottich'], 1.2, -1.05, 0);
        K.weg(
          r2p([
            [0.15, 0.75],
            [-0.3, 1.7],
            [0.1, 2.6],
          ]),
          0.5,
          'tritt'
        );
        K.wiese(sichel(K, 1.5, K.gr(2.6, 3.3, 4.2), 105, 262, 0, -0.1), 'bunt');
        K.pflanze('korbweide', -2.6, K.r(-0.6, 0.2));
        if (K.g > 0) streu(K, ['baerlauch', 'waldmeister', 'akelei'], 6, 1.2, 1.9, 280, 330);
      },
    },
    {
      id: 'regenplatz',
      name: 'Regenplatz unter dem Vordach',
      kurz: 'Trocken sitzen und dem Regen zuhören',
      gut: 'Wenn es auf das Blech trommelt: im Trockenen sitzen, Tee trinken, dem Garten beim Trinken zusehen.',
      gruppe: 'ruhe',
      sucht: 'wand',
      tief: 1.15,
      nah: 1,
      baue(K) {
        const w = K.gr(2.6, 3.4, 4.6);
        K.platz(0, 0, w + 0.6, 2.3, K.eins(['platten', 'splitt']), 'weich', 0);
        K.bau(['anbau-vordach'], 0, -0.25, 0, { w, d: 1.8 }, { kern: true, dach: true });
        K.stell(['bank'], K.gr(-0.25, -0.45, -0.95), -0.72, 0, {
          kern: true,
          auf: [
            [KISSEN, 0.32, 0, 10, 'sitz'],
            [DECKE, -0.3, 0, 0, 'sitz'],
          ],
        });
        K.stell(['beistelltisch', 'hocker'], K.gr(0.72, 0.6, 0.12), -0.72, K.r(-8, 8), {
          auf: [
            [['becher'], -0.08, 0.04, 20],
            [['sz-buch', 'schale'], 0.1, -0.02, 15],
          ],
        });
        if (K.g > 0)
          K.stell(SESSEL, K.gr(0, 1.18, 1.0), -0.5, K.r(-24, -10), { auf: [[FELL, 0, 0.02, 0, 'sitz']] });
        K.stell(['regentonne', 'holzfass'], w / 2 + 0.42, -0.65, 0);
        K.stell(['gummistiefel'], K.gr(0.4, -1.1, -1.85), 0.02, K.r(-20, 20));
        K.stell(L_DREI, -w / 2 - 0.15, 0.55, K.r(-10, 30));
        if (K.g > 1) K.stell(['holzkiste'], 1.75, -0.85, 0);
        K.stell(['terrakotta-gruppe', 'lorbeer'], w / 2 + 0.3, 0.65, -20);
        streu(K, ['baerlauch', 'waldmeister', 'minze'], K.gr(3, 5, 7), 1.8, 2.3, -45, 45);
      },
    },
    // ================================================================ at the table ================================================================
    {
      id: 'fruehstueck',
      name: 'Frühstücksplatz in der Morgensonne',
      kurz: 'Runder Tisch, zwei Stühle, frische Kräuter',
      gut: 'Der erste Kaffee des Tages, mit Sonne im Gesicht und Schnittlauch, den man nur abschneiden muss.',
      gruppe: 'tisch',
      sucht: 'morgen',
      nah: 1.4,
      baue(K) {
        K.platz(
          0,
          0,
          K.gr(3.1, 3.7, 4.6),
          K.gr(2.7, 3.2, 3.9),
          K.eins(['platten', 'splitt', 'platten']),
          'weich',
          K.r(-15, 15)
        );
        K.stell(['tisch-rund'], 0, 0.1, K.r(0, 45), {
          kern: true,
          auf: [
            [['sz-strauss-wiese', 'krug'], 0.03, 0.13, K.r(0, 360)],
            [['sz-fruehstueck', 'holzteller'], -0.04, -0.16, K.r(-15, 15)],
          ],
        });
        const s = (a, d, q = {}) => {
          const p = K.ring(a + K.r(-7, 7), 0.8 + K.r(0, 0.1), 0, 0.1);
          return K.stell(d, p[0], p[1], [0, 0.1], q);
        };
        s(236, STUHL, { kern: true, auf: [[KISSEN, 0, 0.02, 0, 'sitz']] });
        s(128, STUHL, { kern: true, auf: [[KISSEN, 0, 0.02, 0, 'sitz']] });
        if (K.g > 0) s(318, ['holzstuhl', 'bauernstuhl']);
        if (K.g > 1) s(42, ['schemel', 'holzstuhl']);
        K.stell(['kraeuterkisten', 'pflanzkasten-hoch'], K.gr(-1.42, -1.7, -2.05), -0.85, [0.3, 0.4]);
        K.stell(['terrakotta-gruppe', 'lorbeer'], K.gr(1.45, 1.75, 2.15), -0.72, [0, 0.6]);
        if (K.g > 0) K.stell(['fasshortensie', 'zitrone'], 1.75, 0.95, 0);
        K.stell(['giesskanne'], K.gr(-1.2, -1.35, -1.6), 0.55, K.r(20, 120));
        if (K.g > 0) K.beet(sichel(K, 2.05, 3.1, 146, 218, 0, 0), 'stauden');
        for (const id of ['schnittlauch', 'petersilie', 'thymian'].slice(0, K.gr(1, 2, 3))) {
          const p = K.ring(K.r(282, 330), K.gr(1.85, 2.15, 2.6));
          K.pflanze(id, p[0], p[1]);
        }
      },
    },
    {
      id: 'kaffeetafel',
      name: 'Kaffeetafel mit Blumensträußen',
      kurz: 'Lange Tafel, weißes Tuch, Kuchen, Sträuße',
      gut: 'Für Geburtstag, Kirmes oder einfach Sonntag: alle an einem Tisch, jeder auf einem anderen Stuhl.',
      gruppe: 'tisch',
      sucht: 'sued',
      nah: 1,
      baue(K) {
        const lang = K.gibt(['sz-kaffeetafel']),
          h = lang ? 1.15 : 0.55;
        K.stell(['sz-kaffeetafel', 'tisch-holz'], 0, 0, K.r(-5, 5), {
          kern: true,
          auf: lang
            ? []
            : [
                [['krug'], 0.2, 0, 0],
                [['schale'], -0.2, 0.05, 0],
                [['becher'], 0, -0.18, 20],
              ],
        });
        const S = K.misch([
            STUHL,
            ['holzstuhl'],
            ['bauernstuhl'],
            ['schemel'],
            ['klapphocker'],
            ['holzstuhl'],
            ['bauernstuhl'],
            ['hocker'],
          ]),
          n = K.gr(4, 6, 8),
          je = n / 2;
        for (let i = 0; i < n; i++) {
          const vorn = i % 2 ? 1 : -1,
            t = (Math.floor(i / 2) + 0.5) / je;
          K.stell(
            S[i % S.length],
            (t - 0.5) * 2 * h * 0.98 + K.r(-0.09, 0.09),
            vorn * (0.86 + K.r(0, 0.14)),
            (vorn < 0 ? 0 : 180) + K.r(-13, 13),
            { auf: i % 3 === 0 ? [[KISSEN, 0, 0.02, 0, 'sitz']] : [] }
          );
        }
        if (K.g > 0) K.stell(['sz-wimpelkette', 'lichterkette-pfosten'], K.r(-0.3, 0.3), -2.05, K.r(-6, 6));
        if (K.g > 1) K.stell(L_KETTE, 0.2, 2.35, K.r(-6, 6));
        K.stell(['blumenkarre', 'pflanzkasten'], K.gr(-2.2, -2.5, -2.8), 0.9, K.r(40, 80));
        K.stell(['fasshortensie', 'lorbeer'], K.gr(2.1, 2.4, 2.8), -0.95, 0);
        K.stell(L_DREI, K.gr(2.0, 2.3, 2.7), 0.75, K.r(-40, 0));
        if (K.g > 0) K.stell(['holzbottich', 'zinkeimer'], -2.45, -1.0, 0);
        K.wiese(sichel(K, 3.2, K.gr(4.2, 5, 6), 150, 238), 'margerite');
        streu(K, ['phlox', 'sonnenhut'], K.gr(2, 4, 6), 3, 3.4, 60, 100);
      },
    },
    {
      id: 'picknick',
      name: 'Picknick auf der Wiese',
      kurz: 'Karierte Decke, Korb und Margeriten ringsum',
      gut: 'Ohne Aufwand schön: ein gemähter Fleck in der hohen Wiese, eine Decke, Brot und Käse.',
      gruppe: 'tisch',
      sucht: 'blick',
      nah: 0,
      baue(K) {
        K.wiese(
          sichel(K, K.gr(2.0, 2.3, 2.8), K.gr(3.8, 4.8, 6), 34, 326),
          K.eins(['margerite', 'bunt', 'mohn'])
        );
        K.stell(['sz-picknickdecke', 'teppich'], 0, 0, K.r(-22, 22), {
          kern: true,
          auf: [
            [['korb'], -0.55, 0.32, K.r(-30, 30), 0.02],
            [['sz-brotzeit', 'schneidebrett'], 0.1, 0.12, K.r(-40, 40), 0.02],
            [['sz-strauss-wiese', 'krug'], -0.16, 0.42, 0, 0.02],
            [['becher'], 0.42, 0.3, K.r(0, 180), 0.02],
          ],
        });
        K.stell(['sz-kissen-boden', 'kissen'], 1.35, -0.15, K.r(60, 120));
        if (K.g > 0) K.stell(['sz-gitarre', 'korb'], -1.42, -0.2, K.r(-30, 30));
        if (K.g > 1) K.stell(['liegestuhl'], 1.75, 1.05, [0, 0.4]);
        K.stell(L_GLAS, -1.15, 0.95, 0);
        K.weg(
          r2p([
            [0.2, 1.5],
            [-0.4, 2.8],
            [0.25, K.gr(4.2, 5.3, 6.6)],
          ]),
          1.05,
          'gras'
        );
      },
    },
    {
      id: 'grillabend',
      name: 'Grillabend mit Freunden',
      kurz: 'Großer Tisch, Grill, Lichter darüber',
      gut: 'Wenn alle kommen: der Grill so nah, dass der Koch mitredet, und so weit, dass der Rauch vorbeizieht.',
      gruppe: 'tisch',
      sucht: 'abend',
      feuer: true,
      nah: 0.8,
      baue(K) {
        K.platz(
          0.2,
          0,
          K.gr(4.6, 5.4, 6.6),
          K.gr(3.6, 4.2, 5),
          K.eins(['kies', 'splitt']),
          'weich',
          K.r(-12, 12)
        );
        K.stell(['picknicktisch'], -0.2, 0, K.r(-8, 8), {
          kern: true,
          auf: [
            [['sz-strauss-wiese', 'krug'], 0.1, 0.05, 0],
            [['schale'], -0.42, 0.12, 20],
            [['becher'], 0.5, -0.15, 70],
            [L_GLAS, -0.85, -0.05, 0],
            [['sz-brotzeit', 'schneidebrett'], 0.86, 0.1, -15],
          ],
        });
        K.stell(['steingrill', 'grill'], K.gr(2.35, 2.6, 3.1), K.r(-0.5, 0.2), [0, 0.2], { kern: true });
        K.stell(['holzkiste'], K.gr(2.4, 2.7, 3.2), -1.45, K.r(0, 40));
        if (K.g > 0) K.stell(L_KETTE, -0.3, -1.95, K.r(-6, 6));
        if (K.g > 1) K.stell(L_KETTE, -0.1, 1.98, K.r(-6, 6));
        K.stell(['fackeln', 'laterne'], K.gr(-2.3, -2.6, -3), 1.15, 70);
        if (K.g > 0) K.stell(['holzbottich', 'zinkeimer'], -2.5, -0.8, 0);
        if (K.g > 1) K.stell(['sitzkloetze', 'hocker'], 1.9, 1.7, [0, 0]);
        K.beet(sichel(K, K.gr(2.9, 3.3, 4), K.gr(3.7, 4.4, 5.2), 196, 262), 'praerie');
        streu(K, ['salbei', 'thymian', 'rosmarin'], K.gr(2, 3, 5), K.gr(2.6, 3, 3.6), K.gr(2.9, 3.4, 4), 100, 140);
      },
    },
    {
      id: 'sueden',
      name: 'Südliche Ecke',
      kurz: 'Olive, Zitrone, Kies und eine warme Wand',
      gut: 'Ein Stück Italien an der Hauswand: Stein, der die Wärme bis in die Nacht hält, und der Duft von Rosmarin.',
      gruppe: 'tisch',
      sucht: 'wand',
      tief: 1.75,
      nah: 1,
      baue(K) {
        K.platz(
          0,
          0.15,
          K.gr(3.8, 4.6, 5.8),
          K.gr(2.6, 3, 3.6),
          'kies',
          K.eins(['weich', 'stein']),
          K.r(-5, 5)
        );
        K.stell(['gartengarnitur', 'tisch-rund'], 0, 0.05, K.r(-9, 9), {
          kern: true,
          auf: [[['sz-wein', 'becher'], 0, 0, 0, 0.72]],
        });
        K.stell(['olive'], K.gr(-1.5, -1.75, -2.2), -0.85, 0);
        K.stell(['zitrone'], K.gr(1.45, 1.75, 2.15), -0.92, 0);
        if (K.g > 0) K.stell(['feige'], -1.5, 0.75, 0);
        K.stell(['terrakotta-gruppe', 'lorbeer'], K.gr(0.55, 0.7, 1.1), -1.12, K.r(-15, 15));
        if (K.g > 0) K.stell(['wasserschale', 'holzbottich'], 1.72, 0.75, 0);
        K.stell(L_DREI, -0.6, -1.15, K.r(-20, 20));
        if (K.g > 1) K.stell(['schaukelstuhl'], 2.55, 0.35, [0, 0.4]);
        streu(
          K,
          ['lavendel', 'rosmarin', 'salbei', 'thymian'],
          K.gr(4, 7, 10),
          K.gr(2.1, 2.5, 3.1),
          K.gr(2.4, 2.9, 3.6),
          296,
          424
        );
      },
    },
    // ================================================================ flowering, useful ================================================================
    {
      id: 'kraeuterspirale',
      name: 'Kräuterspirale mit Bank',
      kurz: 'Steine, Kräuter, ein Platz zum Riechen',
      gut: 'Oben trocken für Thymian, unten feucht für Minze – und daneben eine Bank, damit man auch dort bleibt.',
      gruppe: 'garten',
      sucht: 'sued',
      nah: 1.3,
      baue(K) {
        K.platz(
          0,
          -0.2,
          K.gr(3.6, 4.2, 5),
          K.gr(3.3, 3.8, 4.4),
          K.eins(['splitt', 'kies', 'mulch']),
          'weich',
          K.r(-25, 25)
        );
        K.stell(['sz-kraeuterspirale', 'kraeuterkisten'], K.r(0.25, 0.45), 0.85, K.r(-30, 30), { kern: true });
        K.stell(['steinbank', 'bank'], -0.7, -1.05, [0.3, 0.9], { kern: true, auf: [[KISSEN, 0.3, 0, 0, 'sitz']] });
        K.stell(['giesskanne'], -1.2, 0.4, K.r(30, 90));
        K.stell(['zinkeimer'], 1.35, -0.55, 0);
        if (K.g > 0)
          K.stell(['schemel', 'hocker'], 0.95, -0.85, 20, { auf: [[['sz-kraeuterkorb', 'korb'], 0, 0, 10]] });
        K.stell(L_GLAS, -0.62, 0.05, 0);
        if (K.g > 0) K.stell(L_HAKEN, 1.85, 0.55, 0);
        if (K.g > 1) K.bau(['insektenhotel'], -2.05, 0.35, 0, {});
        K.weg(
          r2p([
            [-0.6, -1.9],
            [-1.1, -3.1],
            [-0.5, K.gr(-4, -4.8, -6)],
          ]),
          0.5,
          'tritt'
        );
        streu(
          K,
          ['lavendel', 'salbei', 'liebstoeckel', 'minze', 'ringelblume'],
          K.gr(4, 7, 11),
          K.gr(2, 2.3, 2.7),
          K.gr(2.3, 2.8, 3.4),
          20,
          150
        );
      },
    },
    {
      id: 'rosenbogen',
      name: 'Rosenbogen mit Tor',
      kurz: 'Ein Tor aus Rosen, dahinter der Garten',
      gut: 'Macht aus einem Stück Wiese ein Ankommen: durch das Tor, unter den Rosen durch, und der Tag bleibt draußen.',
      gruppe: 'garten',
      sucht: 'blick',
      baue(K) {
        const l = K.gr(2.4, 3.6, 5.4),
          b = K.r(-0.5, 0.5),
          e = K.gr(2.6, 3.4, 4.6);
        K.weg(
          r2p([
            [0.35 + b, -e],
            [0.05, -1.1],
            [0, 0],
            [-0.05, 1.1],
            [-0.45 - b, e],
          ]),
          1.05,
          'kies',
          K.eins(['stein', 'weich', 'stein'])
        );
        K.bau(['rosenbogen'], 0, 0, 0, {}, { kern: true });
        K.bau(['gartentor'], 0, 0, 0, { w: 1.1 }, { kern: true });
        const zaun = K.eins(['kastanie', 'weidenzaun', 'kastanie', 'spaltzaun']);
        for (const s of [-1, 1])
          K.linie(
            'zaun-frei',
            r2p([
              [s * 0.86, 0],
              [s * (0.86 + l * 0.34), K.r(-0.12, 0.05)],
              [s * (0.86 + l * 0.7), -0.25 + K.r(-0.15, 0.1)],
              [s * (0.86 + l), -0.75 + K.r(-0.2, 0.1)],
            ]),
            0.3,
            { zaun, h: zaun === 'weidenzaun' ? 0.9 : 1.05, holz: K.eins(['neu', 'grau']) }
          );
        K.stell(L_HAKEN, -1.0, -0.95, 90);
        K.stell(L_HAKEN, 1.05, -0.8, 270);
        if (K.g > 0) K.stell(['terrakotta-gruppe', 'lorbeer'], 1.3, 0.95, 180);
        for (const s of [-1, 1])
          if (K.g > 0 || s < 0)
            K.beet(K.rund(s * (1.15 + l * 0.42), 0.95 + K.r(-0.1, 0.15), l * 0.78, 1.15, s * 6), 'stauden');
        for (const [x, y] of [
          [-0.95, 0.5],
          [0.95, 0.42],
          [-1.25, 0.32],
          [1.3, 0.35],
        ].slice(0, K.gr(2, 3, 4)))
          K.pflanze('lavendel', x, y + K.r(-0.06, 0.06));
        K.pflanze('hundsrose', -(0.86 + l) - 0.5, -0.9);
        if (K.g > 0) K.pflanze('hundsrose', 0.86 + l + 0.5, -1.0);
      },
    },
    {
      id: 'trockenmauer',
      name: 'Trockenmauer mit Sitznische',
      kurz: 'Warme Steine im Halbrund, mittendrin ein Platz',
      gut: 'Die Mauer speichert die Sonne und gibt sie abends zurück – für dich, für Eidechsen und für Thymian.',
      gruppe: 'garten',
      sucht: 'sued',
      nah: 0.4,
      baue(K) {
        const h = K.gr(0.6, 0.7, 0.8),
          l = K.gr(1.8, 2.3, 3);
        K.platz(0, 0.5, K.gr(2.9, 3.4, 4), K.gr(2.2, 2.5, 2.9), 'platten', 'weich', K.r(-8, 8));
        // two arms of the wall, planted behind, the seat between them
        for (const s of [-1, 1])
          K.bau(
            ['trockenmauer'],
            s * (0.95 + l / 2) * 0.94,
            -0.45 + K.r(-0.05, 0.05),
            -s * K.r(17, 25),
            { w: l, d: 1.1, h, bauart: 'stuetz' },
            { kern: true }
          );
        K.stell(['steinbank', 'bank'], 0, -0.52, K.r(-4, 4), {
          kern: true,
          auf: [
            [KISSEN, -0.35, 0, 5, 'sitz'],
            [KISSEN, 0.32, 0, -8, 'sitz'],
          ],
        });
        K.stell(L_GLAS, -0.78, 0.42, 0);
        K.stell(L_DREI, 0.95, 0.55, K.r(-60, -20));
        if (K.g > 0) K.stell(['wasserschale', 'vogeltraenke', 'holzbottich'], -1.15, 1.35, 0);
        if (K.g > 1) K.stell(['beistelltisch'], 1.05, 1.25, 0, { auf: [[['sz-wein', 'becher'], 0, 0, 0]] });
        K.weg(
          r2p([
            [0.1, 1.9],
            [-0.4, 3.0],
            [0.3, K.gr(3.8, 4.6, 5.6)],
          ]),
          0.5,
          'tritt'
        );
        const R = [K.gr(1.9, 2.2, 2.6), K.gr(2.2, 2.6, 3.1)];
        streu(K, ['thymian', 'lavendel', 'schnittlauch', 'salbei'], K.gr(4, 6, 9), R[0], R[1], 70, 118, 0, 0.3);
        streu(K, ['thymian', 'lavendel', 'schafgarbe'], K.gr(3, 5, 7), R[0], R[1], 242, 290, 0, 0.3);
      },
    },
    {
      id: 'teich',
      name: 'Teich mit Steg',
      kurz: 'Ein kleiner Teich, ein Holzdeck am Wasser',
      gut: 'Am Rand sitzen und nichts tun, während Libellen patrouillieren und abends die Frösche anfangen.',
      gruppe: 'garten',
      sucht: 'sued',
      nah: 0.3,
      baue(K) {
        const w = K.gr(3, 4.2, 6),
          d = K.gr(2.6, 3.2, 4.2),
          uy = 1.1 - d / 2,
          T = K.gibt(['teich-frei'])
            ? K.form('teich-frei', K.rund(0, 1.1, w, d, K.r(-14, 14), 0.12), {}, 0, true, { kern: true })
            : K.bau(K.g ? ['teich'] : ['teich-rund'], 0, 1.1, K.r(-12, 12), { w, d }, { kern: true });
        if (!T) return;
        K.bau(
          ['holzdeck'],
          K.r(-0.3, 0.3),
          uy - 0.45,
          K.r(-7, 7),
          { w: K.gr(2, 2.4, 3), d: 1.6, h: 0.2 },
          { kern: true }
        );
        K.stell(['liegestuhl', 'lehnsessel'], -K.gr(1.75, 2.0, 2.4), uy - 0.65, [0.2, 1.4]);
        if (K.g > 0) K.stell(SESSEL, 2.1, uy - 0.75, [0, 1.3], { auf: [[KISSEN, 0, 0.02, 0, 'sitz']] });
        K.stell(L_DREI, K.gr(1.4, 1.62, 2.0), uy - 0.1, [0, 1]);
        K.stell(L_HAKEN, -w / 2 - 0.75, 1.0, 0);
        if (K.g > 0) K.stell(['leuchtkugeln', 'laterne'], w / 2 + 0.85, 0.95, 60);
        const R = Math.max(w, d) / 2;
        K.wiese(sichel(K, R + 0.75, R + K.gr(1.8, 2.4, 3.2), -72, 74, 0, 1.1), 'bunt');
        K.pflanze('korbweide', w / 2 + 1.5, 2.2);
        if (K.g > 1) K.pflanze('felsenbirne', -w / 2 - 1.9, 2.4);
      },
    },
    {
      id: 'bienenplatz',
      name: 'Bienenplatz',
      kurz: 'Zwei Beuten, eine Tränke, viel Blüte',
      gut: 'Honig aus dem eigenen Garten – und vom Hocker daneben das schönste Kino, das es gibt.',
      gruppe: 'garten',
      sucht: 'morgen',
      nah: 0,
      baue(K) {
        const X = K.gr([0], [-0.62, 0.55], [-1.15, 0.02, 1.1]);
        X.forEach((x, i) =>
          K.stell(
            ['sz-bienenstock'],
            x + K.r(-0.08, 0.08),
            -0.75 + [0, 0.18, -0.12][i % 3] + K.r(-0.05, 0.05),
            K.r(-13, 13),
            { kern: i === 0 }
          )
        );
        K.bau(['insektenhotel'], K.gr(-1.45, -1.95, -2.5), -0.3, K.r(8, 20), {}, {
          kern: !K.gibt(['sz-bienenstock']),
        });
        K.stell(['hocker'], K.gr(1.55, 1.9, 2.4), -0.85, [0.2, 0.6]);
        K.stell(['vogeltraenke', 'holzbottich'], K.gr(1.35, 1.7, 2.1), 0.55, 0);
        if (K.g > 1) K.stell(['sz-smoker', 'zinkeimer'], 2.75, -0.35, 0);
        // the way out stays free, then it flowers
        K.wiese(
          K.rund(K.r(-0.3, 0.3), K.gr(2.7, 3.2, 3.9), K.gr(4.4, 5.8, 7.6), K.gr(2.6, 3.3, 4.2), K.r(-10, 10)),
          'bunt'
        );
        K.beet(sichel(K, 1.75, K.gr(2.6, 3.1, 3.7), 128, 236, 0, -0.45), 'stauden');
        streu(K, ['lavendel', 'salbei', 'phlox', 'sonnenhut'], K.gr(3, 5, 7), 1.5, 2.1, 258, 300);
        K.pflanze('kornelkirsche', K.gr(-2.9, -3.5, -4.2), -1.6);
      },
    },
    {
      id: 'kompostecke',
      name: 'Kompostecke, die schön ist',
      kurz: 'Flechtzaun, Sonnenblumen, Kürbis',
      gut: 'Der nützlichste Platz im Garten muss sich nicht verstecken: Kürbis und Sonnenblume lieben ihn.',
      gruppe: 'garten',
      sucht: 'blick',
      nah: 0.3,
      baue(K) {
        K.platz(0, 0.35, K.gr(3.4, 4, 5), K.gr(2.4, 2.7, 3.1), 'mulch', 'weich', K.r(-10, 10));
        K.bau(['kompost'], K.r(-0.15, 0.15), -0.45, K.r(-5, 5), { w: K.gr(1, 2, 3) }, { kern: true });
        const rr = K.gr(1.75, 2.15, 2.75);
        K.linie(
          'zaun-frei',
          r2p([252, 218, 182, 146, 112].map(a => K.ring(a, rr * K.r(0.97, 1.04), 0, 0.05))),
          0.3,
          { zaun: 'weidenzaun', h: r2(K.r(0.95, 1.15)), holz: 'grau' }
        );
        K.stell(['schubkarre'], K.gr(1.2, 1.5, 1.9), 0.85, K.r(-150, -110));
        K.stell(['zinkeimer'], -K.gr(1.05, 1.35, 1.85), 0.35, 0);
        K.stell(['giesskanne'], -K.gr(0.75, 1.0, 1.4), 0.95, 60);
        if (K.g > 0) K.stell(['sz-klotz', 'hocker'], 0.35, 1.45, 0);
        if (K.g > 1) K.stell(['regentonne'], -2.05, 0.95, 0);
        streu(K, ['sonnenblume'], K.gr(3, 5, 8), rr + 0.4, rr + 0.75, 130, 236);
        streu(K, ['kapuzinerkresse', 'ringelblume'], K.gr(3, 5, 7), rr + 0.2, rr + 0.55, 76, 112);
        K.pflanze('kuerbis', -rr - 0.7, 0.6);
        K.pflanze('beinwell-bocking-14', rr + 0.6, 0.1);
        if (K.g > 0) K.pflanze('holunder', -0.4, -rr - 1.9);
      },
    },
    // ================================================================ for children and hands ================================================================
    {
      id: 'kinderecke',
      name: 'Kinderecke mit Sandkasten und Tipi',
      kurz: 'Sand, ein Zelt und Steine zum Hüpfen',
      gut: 'Alles auf einem Fleck: graben, verstecken, balancieren – und für die Großen eine Bank mit Überblick.',
      gruppe: 'spiel',
      sucht: 'blick',
      nah: 1.3,
      baue(K) {
        const w = K.gr(1.5, 1.8, 2.2);
        K.bau(['sandkasten'], K.gr(0.75, 0.95, 1.2), 0.25, K.r(-16, 16), { w, d: w }, { kern: true });
        K.stell(['sz-tipi', 'bohnentipi'], K.gr(-1.2, -1.45, -1.85), 0.35, K.r(6, 34), { kern: true });
        K.stell(
          ['sz-sandspielzeug', 'zinkeimer'],
          K.gr(0.72, 0.9, 1.1),
          K.gr(1.42, 1.6, 1.85),
          K.r(-30, 30)
        );
        K.stell(STAMM, K.gr(-0.05, 0, 0.2), K.gr(-1.45, -1.65, -1.95), [0, 0.6], {
          auf: [[DECKE, 0.4, 0, 0, 'sitz']],
        });
        if (K.g > 0) K.stell(['sz-wimpelkette', 'lichterkette-pfosten'], -0.2, -2.45, K.r(-6, 6));
        if (K.g > 1) K.bau(['schaukel'], 3.6, -0.6, 78, { w: 2, d: 2.2 });
        K.stell(['korb'], -0.35, 1.35, 20);
        if (K.g > 0) K.stell(L_HAKEN, 2.35, -0.95, 0);
        K.weg(
          r2p([
            [-0.5, 1.65],
            [0.0, 2.5],
            [-0.9, 3.3],
            [-0.2, K.gr(4.1, 4.7, 5.8)],
          ]),
          0.55,
          'tritt'
        );
        streu(K, ['sonnenblume'], K.gr(3, 5, 7), 2.5, 2.9, 262, 304, -0.4, 0);
        streu(K, ['walderdbeere', 'gartenerdbeere'], K.gr(3, 5, 8), 2.3, 2.8, 60, 108, 0.3, 0);
        K.pflanze('johannisbeere-rot', K.gr(2.4, 2.9, 3.4), 1.5);
        K.pflanze('himbeere-herbst', K.gr(2.6, 3.2, 3.8), 0.4);
      },
    },
    {
      id: 'musikecke',
      name: 'Musikecke',
      kurz: 'Strohsofa, Gitarre, Teppich im Gras',
      gut: 'Für den Abend, an dem jemand die Gitarre holt: weich sitzen, warmes Licht, und keiner muss singen können.',
      gruppe: 'spiel',
      sucht: 'abend',
      nah: 0.7,
      baue(K) {
        K.stell(['teppich'], 0.05, -0.1, K.r(-14, 14));
        K.stell(['strohsofa', 'bank'], -0.15, K.gr(-1.25, -1.35, -1.45), K.r(-6, 6), {
          kern: true,
          auf: [[DECKE, 0.45, 0, 12, 'sitz']],
        });
        K.stell(['klapphocker', 'hocker'], 1.05, 0.72, [-0.1, -0.7], { kern: true });
        K.stell(['sz-gitarre', 'korb'], 1.5, 0.05, -40);
        K.stell(['sz-notenstaender'], 0.3, 1.05, [1.0, 0.7]);
        K.stell(['holzfass'], -1.75, -0.35, 0, {
          auf: [
            [L_GLAS, 0, 0, 0],
            [['becher'], 0.18, 0.2, 40],
          ],
        });
        if (K.g > 0) K.stell(['haengesessel', 'schaukelstuhl'], -1.75, 1.15, [0.2, 0]);
        if (K.g > 1) K.stell(['strohsofa', 'bank'], 2.35, -0.85, [0, 0.2]);
        if (K.g > 0) K.stell(L_KETTE, 0, -2.45, K.r(-6, 6));
        K.stell(L_DREI, 1.35, -1.15, K.r(-30, 10));
        if (K.g > 1) K.stell(['feuerschale'], 0.15, 2.5, 0);
        K.stell(['fackeln', 'laterne'], K.gr(-2.0, -2.4, -2.9), -1.75, 20);
        K.wiese(sichel(K, 2.9, K.gr(3.9, 4.8, 5.8), 130, 232, 0, -0.2), 'margerite');
      },
    },
    {
      id: 'werkbank',
      name: 'Werkbank im Freien',
      kurz: 'Hobelbank, Hackklotz und Späne',
      gut: 'Schnitzen, sägen, reparieren, wo die Späne liegen bleiben dürfen – mit Blick in den Garten.',
      gruppe: 'spiel',
      sucht: 'wand',
      tief: 1.7,
      nah: 1,
      baue(K) {
        K.platz(0, 0, K.gr(3.4, 4.2, 5.2), K.gr(2.5, 2.9, 3.4), 'mulch', 'weich', K.r(-6, 6));
        K.stell(['sz-hobelbank', 'pflanztisch'], 0, -0.62, K.r(-4, 4), { kern: true });
        K.stell(['sz-hackklotz', 'schemel'], K.gr(1.2, 1.5, 1.85), 0.45, K.r(-30, 30));
        K.stell(['schemel', 'hocker'], -0.45, 0.35, K.r(-30, 30));
        K.stell(['holzkiste'], K.gr(1.35, 1.65, 2.05), -0.75, K.r(-12, 12));
        K.stell(['werkzeugkasten'], -K.gr(1.15, 1.35, 1.7), 0.22, K.r(-30, 30));
        if (K.g > 0) K.stell(['sz-bretterstapel', 'klappkiste'], -1.75, -0.7, K.r(-8, 8));
        if (K.g > 1) K.stell(['holzfass'], 2.35, 0.0, 0);
        K.stell(['laterne'], K.gr(0.95, 1.05, 1.3), -1.0, 0);
        if (K.g > 0) K.stell(['zinkeimer'], 0.6, 1.0, 0);
        streu(
          K,
          ['minze', 'schafgarbe', 'beinwell-bocking-14'],
          K.gr(2, 4, 6),
          K.gr(1.9, 2.3, 2.8),
          K.gr(2.2, 2.6, 3.2),
          282,
          330
        );
      },
    },
  ];
  return { GRUPPEN, SZENEN, sichel, neben, kurve, streu };
})();
