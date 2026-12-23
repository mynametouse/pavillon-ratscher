// ===================== natur-szenen: the recipes of the ready-made corners (GBSZDATEN, pure) =====================
// Falko, 23.12.2026: „schöne Dekorationen in der Nacht, also auch Beleuchtung … Blumensträuße … stimmungsvolle Kerzen, stimmungsvolle Lichter, alles was sozusagen
// gemütlich macht … die Seele baumeln lassen“. One recipe per corner; gb_szenen.js lays it out and fits it into the garden.
//   id, name, kurz (one line), gut (what it is good for), gruppe
//   sucht   where it turns by itself: 'morgen' | 'abend' | 'sued' | 'blick' | 'bach' | 'wand' | 'baum' | 'sterne'
//   tief    (wand) how far its middle stands from the wall; dock: only a wall a canopy takes hold of; wandHin: the true heading the wall should face
//   braucht: what it is made round (without it the corner is not on the shelf)     haus: it brings a house with it – a price of its own
//   winter: at its best in the cold (its pictures are December's, in summer the shelf offers a look at it)
//   feuer: an open fire – not close to a house      nah: 0 … 1 how much it likes a house near
//   baue(K) sets it with the kit of gb_szenen.js (K.wand: a lamp for the wall behind it). The corner's frame: x to the right, y ahead (where one looks), w a turn clockwise or the point looked at.
// Every thing is named with what may stand in for it (['feuerkorb', 'feuerschale']): what another branch brings is used as soon as it is there.
// Nothing stands in a row: places are given as a hand would set them, the kit's chance (K.r) moves them a little with every mixture.
import { GBSZINSELN } from './gb_szenen_inseln.js'; // v27-insel
export const GBSZDATEN = (() => {
  const { sin, PI } = Math,
    r2 = v => Math.round(v * 100) / 100,
    r2p = P => P.map(p => [r2(p[0]), r2(p[1])]);
  const GRUPPEN = [
    ['feuer', 'Am Feuer und bei Licht'],
    ['ruhe', 'Zum Ausruhen'],
    ['tisch', 'Am Tisch'],
    ['garten', 'Blühend und nützlich'],
    ['insel', 'Pflanzinseln'], // v27-insel: plants that help one another
    ['spiel', 'Spielen und werken'],
  ];
  // things that light the evening, each with what stands in for it
  const L_HAKEN = ['laterne-haken', 'laterne'],
    L_DREI = ['laternen-gruppe', 'laterne'],
    L_GLAS = ['glaeser-licht', 'sturmlaterne'],
    SESSEL = ['lehnsessel', 'schaukelstuhl'],
    STAMM = ['stammbank', 'bank'],
    DECKE = ['sz-wolldecke'],
    FELL = ['sz-schaffell'],
    KISSEN = ['sz-kissen'],
    KISSEN2 = ['sz-kissen-rost', 'sz-kissen'],
    KISSEN3 = ['sz-kissen-leinen', 'sz-kissen'],
    STUHL = ['bauernstuhl', 'holzstuhl'],
    BANK = ['sz-gartenbank', 'bank'],
    KLOTZ = ['sz-klotz', 'hocker'],
    ROSEN = ['strauss-rosen', 'vase'],
    WIESE = ['strauss-wiese', 'krug'],
    DAHLIEN = ['strauss-dahlien', 'vase'],
    GRAESER = ['leuchtgraeser', 'leuchtkugeln', 'laterne'],
    KUGELN = ['leuchtkugeln', 'laterne'];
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
        const R0 = K.gr(1.72, 1.85, 2.15);
        K.platz(
          0,
          -0.15,
          K.gr(4.2, 4.8, 6.1),
          K.gr(3.9, 4.4, 5.5),
          K.eins(['mulch', 'kies', 'mulch']),
          'weich',
          K.r(-20, 20)
        );
        K.stell(
          K.eins([['lagerfeuer'], ['lagerfeuer'], ['kesselfeuer'], ['lagerfeuer']]).concat('feuerkorb', 'feuerschale'),
          0,
          0,
          K.r(0, 90),
          {
            kern: true,
          }
        );
        // seats in a loose horseshoe, open towards the view
        const s = (ids, a, r, q) => {
          const p = K.ring(a + K.r(-4, 4), r + K.r(-0.06, 0.1));
          return K.stell(ids, p[0], p[1], [0, 0], q);
        };
        s(STAMM, 196, R0 + 0.05, {
          kern: true,
          auf: [
            [DECKE, K.r(0.38, 0.55), 0, K.r(-14, 14), 'sitz'],
            [KISSEN2, K.r(-0.5, -0.35), 0, K.r(-20, 20), 'sitz'],
          ],
        });
        s(STAMM, 112, R0 + 0.1, { auf: [[FELL, -0.35, 0, K.r(-8, 8), 'sitz']] });
        if (K.g > 0) s(SESSEL, 270, R0 + 0.12, { auf: [[KISSEN, 0, 0.02, K.r(-6, 6), 'sitz']] });
        if (K.g > 1) {
          s(['strohsofa', 'bank'], 314, R0 + 0.55, {});
          s(SESSEL, 58, R0 + 0.4, { auf: [[KISSEN3, 0, 0.03, K.r(-9, 9), 'sitz']] });
        }
        const e = (ids, a, r, w = K.r(0, 360), q) => {
          const p = K.ring(a, r);
          return K.stell(ids, p[0], p[1], w, q);
        };
        // bread and cheese on a stump between the seats, wood within reach
        e(KLOTZ, K.gr(243, 238, 238), R0 + 0.12, K.r(-30, 30), {
          auf: [[['sz-brotzeit', 'schneidebrett'], 0, 0, K.r(-25, 25)]],
        });
        e(['holzkiste'], 154, R0 + 0.55, K.r(-30, 60));
        e(['sz-hackklotz', 'schemel'], K.gr(60, 64, 86), R0 + 0.95, K.r(0, 360));
        if (K.g > 0) e(['sz-gitarre', 'korb'], 296, R0 + 0.42, [0, 0]);
        if (K.g > 1) e(['sitzkloetze', 'hocker'], 18, R0 + 0.75, [0, 0]);
        e(L_DREI, 172, R0 + 0.62, K.r(-40, 40));
        e(L_GLAS, 221, R0 + 0.72, 0);
        if (K.g > 0) e(L_HAKEN, 318, R0 + 1.15, K.r(0, 360));
        // a warm back: a soft bed behind the logs, lights over it
        if (K.g > 0) {
          K.beet(sichel(K, R0 + 1.3, R0 + 2.5, 138, 246), K.eins(['graeser', 'praerie', 'stauden']));
          K.seil(K.eins(['birnen', 'laternen', 'birnen']), [
            K.ring(236, R0 + 1.2),
            K.ring(192, R0 + 1.35),
            K.ring(147, R0 + 1.25),
          ]);
        } else streu(K, ['schafgarbe', 'phlox', 'salbei'], 5, R0 + 1.1, R0 + 1.5, 150, 240);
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
        const l = K.gr(3.6, 5.4, 7.6),
          a = K.gr(0.75, 1.15, 1.6) * (K.oft(0.5) ? 1 : -1),
          P = r2p([
            [-0.5 * a, -l],
            [0.75 * a, -l * 0.52],
            [K.r(-0.25, 0.25), 0],
            [-0.8 * a, l * 0.5],
            [0.45 * a, l],
          ]),
          b = K.r(1.05, 1.2);
        // (short grass where one walks and sits, whatever grows around)
        K.weg(P, r2(b + 2.7), 'gras', 'weich', { leise: true });
        K.weg(P, r2(b), K.eins(['kies', 'kies', 'splitt']), 'weich', { kern: true });
        const n = K.gr(4, 6, 9),
          F = kurve(P),
          tor = neben(F, 0.07, 0);
        // it begins under an arch of willow and lights
        K.stell(['lichterbogen'], tor.x, tor.y, tor.w, { los: true });
        // lanterns now left, now right, never two at the same distance
        let seite = K.oft(0.5) ? 1 : -1;
        for (let i = 0; i < n; i++) {
          const t = Math.min(0.97, Math.max(0.16, 0.12 + (0.88 * (i + 0.5 + K.r(-0.18, 0.18))) / n)),
            q = neben(F, t, seite * (b / 2 + K.r(0.3, 0.6)));
          K.stell(
            i % 4 === 2 ? GRAESER : i % 4 === 1 && K.oft(0.4) ? KUGELN : L_HAKEN,
            q.x,
            q.y,
            q.w + (seite > 0 ? 90 : 270) + K.r(-30, 30)
          );
          seite = K.oft(0.8) ? -seite : seite;
        }
        // a signpost where it begins, a glowing trunk where it ends
        if (K.g > 0) {
          const a0 = neben(F, 0.02, K.breit('lichterbogen', 1.9) / 2 + 0.75),
            z = neben(F, 0.98, seite * (b / 2 + 0.45));
          K.bau(['wegweiser'], a0.x, a0.y, a0.w, { h: 1.5 });
          K.bau(['stammlampe'], z.x, z.y, z.w);
        }
        const q = neben(F, 0.02, -(K.breit('lichterbogen', 1.9) / 2 + 0.55));
        K.stell(L_DREI, q.x, q.y, q.w + 250);
        // small beds in the inside of its bends, a bench half way
        const M = K.gr(
          [[0.3, 1]],
          [
            [0.26, 1],
            [0.76, -1],
          ],
          [
            [0.24, 1],
            [0.77, -1],
          ]
        );
        for (const [t, s] of M) {
          const m = neben(F, t, s * Math.sign(-a) * (b / 2 + 1.25));
          K.beet(
            K.rund(m.x, m.y, K.r(2.6, 3.4), K.r(1.3, 1.7), m.w + 90),
            K.eins(['weiss', 'weiss', 'graeser', 'stauden'])
          );
        }
        if (K.g > 0) {
          const s = Math.sign(a),
            m = neben(F, 0.52, s * (b / 2 + 0.75)),
            z = neben(F, 0.52, -s * 3);
          K.stell(BANK, m.x, m.y, [z.x, z.y], { auf: [[KISSEN2, K.r(-0.4, 0.4), 0.02, K.r(-10, 10), 'sitz']] });
        }
        for (let i = 0; i < K.gr(3, 5, 7); i++) {
          const v = neben(F, K.r(0.12, 0.92), (K.oft(0.5) ? 1 : -1) * (b / 2 + K.r(0.25, 0.4)));
          K.pflanze(K.eins(['salbei', 'schafgarbe', 'akelei']), v.x, v.y);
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
            [K.eins([ROSEN, DAHLIEN, ROSEN]), K.r(-0.03, 0.03), 0.17, K.r(0, 360)],
            [['kerze'], -0.27, -0.02, 0],
            [['kerze'], 0.26, 0.0, 40],
            [['sz-wein', 'becher'], 0.02, -0.2, K.r(-20, 20)],
          ],
        });
        K.stell(STUHL, -0.76, -0.3, [0, 0.25], { kern: true, auf: [[KISSEN, 0, 0, K.r(-3, 3), 'sitz']] });
        K.stell(STUHL, 0.74, -0.34, [0, 0.22], { kern: true, auf: [[KISSEN2, 0, 0, K.r(-3, 3), 'sitz']] });
        // lights in a V over the two, from post to post
        K.seil(
          K.eins(['birnen', 'punkte', 'lampions', 'birnen']),
          K.g > 1
            ? [
                [-2.6, 1.6],
                [-1.9, -1.95],
                [2.1, -1.85],
                [2.5, 1.7],
              ]
            : [
                [-2.1, K.r(1.2, 1.45)],
                [K.r(-0.1, 0.25), -1.95],
                [2.15, K.r(1.1, 1.35)],
              ]
        );
        // light on the ground, near and far
        K.stell(L_DREI, 1.15, 0.7, K.r(-30, 30));
        K.stell(L_GLAS, -1.08, 0.55, 0);
        K.stell(L_GLAS, K.r(0.1, 0.3), 1.12, 90);
        if (K.g > 0) K.stell(KLOTZ, -1.45, -0.35, 0, { auf: [[['kerzenkranz', 'kerze'], 0, 0, K.r(0, 90)]] });
        K.stell(['fasshortensie', 'lorbeer'], K.gr(-1.6, -1.35, -1.5), K.gr(-1.0, -1.25, -1.4), 0);
        if (K.g > 0) K.stell(['terrakotta-gruppe', 'geranien', 'lorbeer'], 1.62, -0.95, K.r(-25, 10));
        if (K.g > 1) K.stell(L_HAKEN, 2.0, 0.95, 30);
        K.pflanze('hundsrose', K.r(-0.5, 0.5), -3.0);
        if (K.g > 0) {
          K.pflanze('salbei', 2.05, 0.05);
          K.pflanze('salbei', 1.95, 0.45);
          K.pflanze('salbei', -1.95, 0.25);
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
      winter: true,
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
        K.stell(SESSEL, -0.98, -1.02, [0.1, 0.6], { kern: true, auf: [[FELL, 0, 0.02, 0, 'sitz']] });
        K.stell(SESSEL, 1.0, -0.95, [0, 0.6], { kern: true, auf: [[FELL, 0, 0.02, 0, 'sitz']] });
        K.stell(KLOTZ, 0.02, -1.22, 0, { auf: [[['kerzenkranz', 'becher'], 0, 0, K.r(0, 180)]] });
        if (K.g > 0)
          K.stell(STAMM, -1.75, 0.6, [0, 0.4], {
            auf: [
              [FELL, 0.35, 0, 5, 'sitz'],
              [DECKE, -0.45, 0, -10, 'sitz'],
            ],
          });
        if (K.g > 1) K.stell(STAMM, 1.95, 0.75, [0, 0.4], { auf: [[FELL, -0.2, 0, -8, 'sitz']] });
        K.stell(['holzkiste'], 1.8, -0.15, K.r(-20, 20));
        // two small spruces, one left, one right, not alike
        K.stell(['sz-lichterbaum', 'lorbeer'], -2.0, -1.45, 0);
        if (K.g > 0) K.stell(['sz-lichterbaum', 'lorbeer'], 2.15, -1.6, 90);
        K.stell(L_DREI, 0.4, -1.95, K.r(-20, 20));
        K.stell(L_GLAS, -0.62, 1.2, 0);
        // (v25-sinn: out in front, away from the string of lights and the seat)
        if (K.g > 0) K.stell(['schwedenfeuer', 'laterne'], 1.2, 2.5, K.r(0, 90));
        if (K.g > 1) K.stell(L_HAKEN, -2.4, 1.7, 0);
        if (K.g > 0)
          K.seil(K.eins(['birnen', 'laternen', 'laub']), [
            [-2.65, 1.0],
            [K.r(-0.2, 0.2), -2.6],
            [2.75, 0.4],
          ]);
        // (red hips in the snow; no yew – deadly to goats, and children live here)
        K.pflanze('hundsrose', -3.3, -2.5);
        if (K.g > 0) K.pflanze('hundsrose', 3.4, -2.8);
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
        // (short grass where one walks and sits, whatever grows around)
        K.maehen(-0.1, 0.55, K.gr(4.2, 5, 6), K.gr(3.8, 4.6, 5.2));
        K.wiese(sichel(K, K.gr(2.3, 2.7, 3.1), K.gr(3.7, 4.6, 5.8), 40, 320), 'hoch');
        K.stell(['sonnenliege', 'liegestuhl'], -0.66, -0.15, K.r(-10, -3), {
          kern: true,
          auf: [[DECKE, 0, 0.55, K.r(-8, 8), 'sitz']],
        });
        K.stell(['sonnenliege', 'liegestuhl'], 0.6, -0.05, K.r(4, 12), {
          kern: true,
          auf: [[DECKE, 0.02, 0.62, K.r(-8, 8), 'sitz']],
        });
        K.stell(['sz-fernrohr'], 1.75, 0.5, K.r(-20, 20));
        // one red lamp, one pot of tea – nothing that dazzles
        K.stell(['hocker'], -1.5, -0.4, 0, {
          auf: [
            [['sz-rotlicht', 'sturmlaterne'], -0.09, 0.07, 0],
            [['becher'], 0.03, -0.09, 20],
          ],
        });
        if (K.g > 0) K.stell(['sz-wiesendecke', 'teppich'], -0.35, 2.05, K.r(168, 192));
        if (K.g > 1) K.stell(['klapphocker'], 2.1, -0.75, [1.75, 0.5]);
        if (K.g > 1) K.stell(['sz-wiesendecke', 'teppich'], -2.35, 1.35, K.r(140, 160));
        K.weg(
          r2p([
            [0.55, 3.15],
            [0.85, 4.1],
            [0.3, K.gr(4.9, 5.5, 6.7)],
          ]),
          1.0,
          'gras'
        );
      },
    },
    {
      id: 'kino',
      name: 'Kinoabend unter Sternen',
      kurz: 'Leinwand, Strohballen, Decken und Lichter',
      gut: 'Ein alter Film, eine Decke um die Schultern, und in der Pause sieht man die Milchstraße.',
      gruppe: 'feuer',
      sucht: 'blick',
      braucht: ['freiluftkino'],
      nah: 0.6,
      baue(K) {
        // (short grass where one walks and sits, whatever grows around)
        const w = K.gr(3.6, 4.4, 5.4),
          d = K.gr(6, 7.2, 8);
        K.maehen(0, -0.2, w + K.gr(1.6, 2.2, 2.8), d + 1.6);
        // (its screen stands at its back, the rows look at it: turned, so that the corner looks ahead at the film)
        K.bau(['freiluftkino'], 0, 0, 180, { w, d, h: K.gr(3, 3.2, 3.5) }, { kern: true });
        // for those who lie: a blanket in front of the first row; cushions beside the bales
        K.stell(
          ['sz-wiesendecke', 'teppich'],
          K.gr(-w / 2 - 1.15, -w / 2 - 1.2, -w / 2 - 1.25),
          K.gr(-0.2, 0.1, 0.3),
          K.r(-14, 6)
        );
        K.stell(['kissen-decke', 'kissen'], w / 2 + 0.55, -0.6, K.r(150, 200));
        if (K.g > 1) K.stell(['strohsofa', 'bank'], w / 2 + 1.35, 0.35, [0, d / 2]);
        // apples and something hot on a stump, light only behind the rows
        K.stell(KLOTZ, w / 2 + 0.6, -1.75, 0, { auf: [[['apfelschale', 'schale'], 0, 0, K.r(0, 90)]] });
        K.stell(L_DREI, -w / 2 - 0.65, -d / 2 + 0.5, K.r(-30, 30));
        K.stell(L_HAKEN, w / 2 + 0.7, -d / 2 + 0.35, 0);
        if (K.g > 0) K.stell(['fackeln', 'laterne'], -w / 2 - 1.0, -d / 2 - 0.65, 20);
        K.seil(K.eins(['punkte', 'birnen']), [
          [-w / 2 - 0.4, -d / 2 - 0.9],
          [w / 2 + 0.5, -d / 2 - 0.75],
        ]);
        K.wiese(sichel(K, d / 2 + 1.1, d / 2 + K.gr(2, 2.6, 3.2), 52, 128), 'hoch');
        if (K.g > 0) K.wiese(sichel(K, d / 2 + 1.1, d / 2 + 2.4, 236, 300), 'margerite');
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
        const v = K.gr(0, 0, 0.85);
        // (short grass where one walks and sits, whatever grows around)
        K.maehen(0.1, 1.3 + v, K.gr(3.8, 4.6, 5.2), K.gr(3, 3.4, 3.8));
        // (where no tree stands yet: one, and the second kind it needs for its blossom)
        K.pflanze('apfel-rebella', 0, 0, { baum: true });
        K.pflanze('apfel-rewena', -4.9, -3.4, { baum: true });
        const sitz = (x, y, w, q) => K.stell(SESSEL, x, y, w, q);
        if (K.g > 1) K.stell(['baumbank'], 0, 0, K.r(-15, 15), { um: true });
        K.seil('baum', [
          [-1.5, -0.5],
          [1.5, 0.6],
        ]);
        sitz(K.gr(-0.1, -0.76, -0.85), 1.3 + v, K.r(-9, -2), {
          kern: true,
          auf: [[KISSEN2, 0, 0.02, K.r(-5, 5), 'sitz']],
        });
        if (K.g > 0) sitz(0.95, 1.38 + v, K.r(6, 16), { auf: [[KISSEN, 0, 0.02, K.r(-5, 5), 'sitz']] });
        K.stell(['beistelltisch', 'hocker'], K.gr(0.8, 0.09, 0.05), 1.46 + v, K.r(-12, 12), {
          auf: [
            [['sz-buch', 'schale'], -0.1, 0.07, K.r(-22, 22)],
            [['becher'], 0.12, -0.13, K.r(0, 40)],
          ],
        });
        K.stell(KLOTZ, K.gr(-0.95, -1.62, -1.75), 1.25 + v, 0, { auf: [[DECKE, 0, 0, K.r(-12, 12)]] });
        K.stell(['korb'], K.gr(-1.05, -1.6, -1.7), 1.85 + v, 10);
        K.stell(L_HAKEN, K.gr(1.45, 1.8, 1.95), 0.95 + v, K.r(-30, 30));
        if (K.g > 0) K.stell(['windspiel', 'laterne'], -1.3, 0.35, K.r(-40, 40));
        if (K.g > 0) K.stell(L_GLAS, 1.75, 2.0 + v, 0);
        if (K.g > 1) K.stell(['blumenampel', 'geranien'], 2.1, -0.4, 0);
        // stepping stones lead to it, spring flowers and wild strawberries round the trunk
        K.weg(
          r2p([
            [K.r(0.0, 0.25), 2.35 + v],
            [K.r(0.7, 1.1), 3.6 + v],
            [K.r(0.3, 0.8), K.gr(4.6, 5.4, 6.8) + v],
          ]),
          0.5,
          'tritt'
        );
        if (K.g > 0) K.beet(sichel(K, 0.85, K.gr(1.8, 2.1, 2.7), 128, 232), 'schatten');
        streu(
          K,
          ['narzisse', 'walderdbeere', 'akelei', 'waldmeister'],
          K.gr(8, 7, 10),
          0.8,
          1.75,
          K.gr(105, 78, 74),
          K.gr(255, 124, 126)
        );
        if (K.g > 0) streu(K, ['walderdbeere', 'waldmeister', 'narzisse'], K.gr(0, 5, 7), 0.85, 1.7, 238, 284);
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
        // (short grass where one walks and sits, whatever grows around)
        K.maehen(0.1, 0.35, K.gr(4.6, 5.2, 6.2), K.gr(3.2, 3.7, 4.6));
        K.stell(['haengematte'], 0, 0, K.r(-12, 12), { kern: true });
        K.stell(['hocker'], K.r(0.5, 0.9), 1.05, K.r(0, 40), {
          auf: [
            [['sz-buch', 'schale'], -0.03, 0.05, K.r(-30, 30)],
            [['becher'], 0.05, -0.16, 0],
          ],
        });
        K.stell(L_HAKEN, -2.05, 0.8, 20);
        if (K.g > 0) K.stell(GRAESER, 2.0, -0.95, K.r(0, 90));
        K.stell(['windspiel', 'laterne'], K.gr(1.95, 2.05, 2.2), 0.85, K.r(-30, 30));
        if (K.g > 1) K.stell(['haengesessel', 'liegestuhl'], 2.75, 1.75, [0.2, 0.6]);
        if (K.g > 1) K.stell(['sz-wiesendecke', 'teppich'], -1.35, 2.35, K.r(150, 200));
        // tall grass on two sides, a mown way in
        K.wiese(sichel(K, 2.1, K.gr(3.3, 4.2, 5.4), 118, 262), 'hoch');
        if (K.g > 0) K.wiese(sichel(K, 2.9, 4.4, 300, 344), 'margerite');
        K.weg(
          r2p([
            [0.7, 1.9],
            [1.4, 3.2],
            [0.8, K.gr(4.2, 5.2, 6.8)],
          ]),
          1.0,
          'gras'
        );
        // the grove: what one may pick and eat, content with half a day of sun
        const B = ['felsenbirne', 'aronia', 'mispel', 'johannisbeere-gold', 'holunder', 'brombeere-dornenlos'],
          n = K.gr(3, 4, 5);
        for (let i = 0; i < n; i++) {
          const p = K.ring(105 + (170 * (i + K.r(0.25, 0.75))) / n, K.gr(3, 3.7, 4.4) + K.r(-0.25, 0.4));
          K.pflanze(B[(i + K.k) % B.length], p[0], p[1]);
        }
      },
    },
    {
      id: 'abendbank',
      name: 'Bank für den Sonnenuntergang',
      kurz: 'Eine Bank, Salbeiduft und der Westen',
      gut: 'Der Platz für die letzte halbe Stunde des Tages, zu zweit und mit einem Glas in der Hand.',
      gruppe: 'ruhe',
      sucht: 'abend',
      baue(K) {
        K.platz(
          0,
          0.3,
          K.gr(2.7, 3.2, 4.4),
          K.gr(1.8, 2.1, 2.7),
          K.eins(['splitt', 'platten', 'kies']),
          'weich',
          K.r(-10, 10)
        );
        // now and then one that swings from its beam
        if (K.g > 0 && K.k % 3 === 2 && K.gibt(['schwebebank']))
          K.bau(['schwebebank'], K.gr(0, -0.15, -0.4), -0.5, K.r(-4, 4), {}, { kern: true });
        else
          K.stell(BANK, K.gr(0, -0.1, -0.35), -0.3, K.r(-6, 6), {
            kern: true,
            auf: [
              [KISSEN2, -0.5, 0.03, K.r(-8, 8), 'sitz'],
              [KISSEN3, 0.02, 0.03, K.r(-8, 8), 'sitz'],
              [DECKE, 0.52, 0.04, K.r(-12, 12), 'sitz'],
            ],
          });
        K.stell(KLOTZ, K.gr(1.08, 1.02, 0.8), -0.02, 0, { auf: [[['sz-wein', 'becher'], 0, 0, K.r(-30, 30)]] });
        if (K.g > 1) K.stell(SESSEL, 1.55, -0.1, [0.5, 2.2], { auf: [[KISSEN, 0, 0.02, 0, 'sitz']] });
        K.stell(L_HAKEN, K.gr(-1.15, -1.3, -1.55), 0.15, 0);
        K.stell(L_GLAS, K.gr(1.2, 1.25, 1.4), 0.75, 0);
        if (K.g > 0) K.stell(['fasshortensie', 'lorbeer'], -1.85, -0.75, 0);
        // (v25-sinn: beside the way in, not at its end – one walked straight into the fire)
        if (K.g > 1) K.stell(['feuerkorb', 'feuerschale'], -0.95, 1.62, 0);
        K.beet(
          sichel(K, K.gr(1.25, 1.45, 1.8), K.gr(2.2, 2.8, 3.4), 118, 244, 0, -0.1),
          K.eins(['stauden', 'falter', 'graeser'])
        );
        for (const [x, y] of [
          [1.6, 0.35],
          [1.85, 0.05],
          [-1.65, 0.85],
          [-1.95, 0.55],
          [1.95, 0.55],
          [-1.45, 1.15],
        ].slice(0, K.gr(3, 5, 6)))
          K.pflanze('salbei', x + K.gr(-0.1, 0.05, 0.85) * Math.sign(x) + K.r(-0.07, 0.07), y + K.r(-0.08, 0.08));
        K.weg(
          r2p([
            [0.2, 1.45],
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
        // (short grass where one walks and sits, whatever grows around)
        K.maehen(0.1, 0.35, K.gr(4, 4.8, 5.6), K.gr(2.6, 2.9, 3.2));
        K.stell(STAMM, 0, -0.2, K.r(-8, 8), {
          kern: true,
          auf: [
            [DECKE, 0.5, 0, K.r(-12, 12), 'sitz'],
            [KISSEN2, -0.3, 0, K.r(-20, 20), 'sitz'],
          ],
        });
        K.stell(['steinbank', 'hocker'], K.gr(1.85, 1.95, 2.2), 0.45, [0.3, 1.6]);
        K.stell(L_HAKEN, -1.35, 0.15, 0);
        K.stell(L_GLAS, 0.95, 0.75, 0);
        if (K.g > 0) K.stell(GRAESER, -1.95, 0.95, 30);
        if (K.g > 0) K.stell(['windspiel', 'laterne'], 1.25, -0.75, K.r(-30, 30));
        if (K.g > 1) K.stell(['wasserschale', 'holzbottich'], 2.45, -0.85, 0);
        // lights and stepping stones at the water itself
        if (K.g > 0) K.ufer(['ufer-lichter'], K.gr(0, 1.1, 1.6));
        if (K.g > 1) K.ufer(['ufer-tritte'], -2.2);
        K.stell(['korb'], -0.75, 0.55, 20);
        K.weg(
          r2p([
            [0.15, 0.85],
            [-0.3, 1.75],
            [0.1, 2.6],
          ]),
          0.5,
          'tritt'
        );
        K.wiese(sichel(K, 1.6, K.gr(2.6, 3.3, 4.2), 105, 262, 0, -0.1), 'bunt');
        // (behind the benches, two crowns' width off: its twigs hang over the meadow, not across the seats)
        K.pflanze('korbweide', -3.2, K.r(-2.9, -2.5));
        streu(K, ['minze', 'baerlauch', 'beinwell-bocking-14'], K.gr(4, 7, 9), 1.3, 2.0, 280, 335);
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
      dock: true,
      nah: 1,
      baue(K) {
        // (up to 3.3 m the roof stands on its two corner posts and nothing is in the view; the wide one has three bays: the bench, the way
        // in, the armchair)
        const w = K.gr(2.6, 3.3, 4.6);
        K.platz(0, 0, w + 0.6, 2.3, K.eins(['platten', 'splitt']), 'weich', 0);
        K.bau(['anbau-vordach'], 0, -0.25, 0, { w, d: 1.8 }, { kern: true, dach: true });
        K.stell(BANK, K.gr(-0.3, -0.62, -1.42), -0.62, 0, {
          kern: true,
          auf: [
            [KISSEN, 0.45, 0.02, K.r(-6, 6), 'sitz'],
            [KISSEN3, -0.05, 0.02, K.r(-6, 6), 'sitz'],
            [DECKE, -0.55, 0.03, K.r(-6, 6), 'sitz'],
          ],
        });
        K.stell(['beistelltisch', 'hocker'], K.gr(0.92, 0.5, -0.12), -0.66, K.r(-8, 8), {
          auf: [
            [['becher'], -0.08, -0.12, 20],
            // (a game of nine men's morris, left in the middle)
            [K.k % 2 ? ['brettspiel', 'sz-buch'] : ['sz-buch', 'schale'], 0.06, 0.08, K.k % 2 ? 0 : 15],
          ],
        });
        // (between two posts it looks straight ahead, else towards the bench)
        if (K.g > 0)
          K.stell(SESSEL, K.gr(0, 1.12, 1.49), -0.42, K.g > 1 ? K.r(-5, 5) : K.r(-24, -10), {
            auf: [[FELL, 0, 0.02, 0, 'sitz']],
          });
        K.stell(['regentonne', 'holzfass'], w / 2 + 0.42, -0.65, 0);
        if (K.g > 1) K.stell(['stiefelblumen', 'gummistiefel'], -w / 2 - 0.35, 0.05, K.r(-20, 20));
        else K.stell(['gummistiefel'], K.gr(0.35, -0.95, 0), 0.1, K.r(-14, 14));
        K.stell(L_DREI, -w / 2 - 0.98, 0.52, K.r(-10, 30)); // (v25-sinn: beside the canopy's post and its rain butt, not in them – the pots as well)
        if (K.g > 1) K.stell(['holzkiste'], 0.62, -0.85, 0); // (v26-zusammen: a hand's breadth between the bench, the table and the wood)
        if (K.g > 0) K.stell(['blumenampel', 'geranien'], -w / 2 - 0.45, -0.5, K.r(-20, 20));
        K.stell(['terrakotta-gruppe', 'geranien', 'lorbeer'], w / 2 + 0.82, 0.5, -20);
        // (beside the front, not before it)
        K.stell(['windspiel', 'laterne'], w / 2 + 0.75, 1.35, K.r(-20, 20));
        K.wand(['wandlaterne'], K.gr(-w / 2 - 0.3, -w / 2 - 0.35, -w / 2 - 0.4), 1.75);
        if (K.g > 0) K.wand(['wandlaterne'], w / 2 + 0.35, 1.75);
        streu(K, ['baerlauch', 'waldmeister', 'minze'], K.gr(4, 6, 8), 1.8, 2.3, -45, 30);
      },
    },
    {
      id: 'schaeferwagen',
      name: 'Schäferwagen am Feuer',
      kurz: 'Ein Zimmer auf Rädern, davor zwei Sessel',
      gut: 'Einschlafen mit dem Knistern draußen: der Wagen steht auf Platten und zieht um, wenn du es willst.',
      gruppe: 'ruhe',
      sucht: 'blick',
      braucht: ['schaeferwagen'],
      haus: true,
      feuer: true,
      nah: 0.2,
      baue(K) {
        const d = K.gr(3.6, 4.8, 6.2),
          y = -d / 2 - 0.9;
        // its door looks where the corner looks, steps come down to the fire
        K.bau(['schaeferwagen'], K.gr(-0.9, -1.1, -1.2), y, K.r(-7, 3), { w: K.gr(2.1, 2.3, 2.4), d }, { kern: true });
        K.platz(
          0.55,
          1.35,
          K.gr(3.2, 3.7, 4.4),
          K.gr(2.9, 3.2, 3.6),
          K.eins(['splitt', 'kies', 'mulch']),
          'weich',
          K.r(-15, 15)
        );
        K.stell(['feuerkorb', 'feuerschale'], 0.8, 2.08, K.r(0, 60), { kern: true }); // (v25-sinn: 3 m from the wagon)
        K.stell(SESSEL, 1.75, 0.55, [0.7, 2], { kern: true, auf: [[FELL, 0, 0.02, 0, 'sitz']] });
        if (K.g > 0) K.stell(SESSEL, -0.65, 1.15, [0.7, 2.1], { auf: [[KISSEN2, 0, 0.02, K.r(-6, 6), 'sitz']] });
        K.stell(KLOTZ, K.gr(0.55, 0.62, 0.65), 0.45, 0, { auf: [[['teetablett', 'becher'], 0, 0, K.r(-20, 20)]] });
        K.stell(['holzkiste'], 0.75, -1.05, K.r(-8, 8));
        K.stell(['gummistiefel'], K.gr(0.75, 0.8, 0.85), -0.35, K.r(60, 110));
        K.stell(['kraeuterkisten', 'pflanzkasten-hoch'], K.gr(1.55, 1.8, 2.0), K.gr(-1.5, -1.9, -2.2), [3, -1]);
        K.stell(L_HAKEN, 2.35, 1.6, 0);
        K.stell(L_DREI, -2.35, 0.35, K.r(-30, 30));
        if (K.g > 1) K.stell(['haengesessel', 'schaukelstuhl'], 2.9, -0.35, [0.5, 2.5]);
        // a string of lights from the wagon's corner round the fire to two posts (v25-sinn: over it the cable would melt)
        K.seil(K.eins(['birnen', 'laternen']), [
          [0.45, -1.0 - K.gr(0.5, 0.8, 1)],
          [2.95, K.r(3.2, 3.4)],
          [-1.9, 3.5],
        ]);
        K.wiese(sichel(K, d / 2 + 0.9, d / 2 + K.gr(2, 2.7, 3.2), 150, 262, -1, y), 'bunt');
        streu(K, ['salbei', 'thymian', 'phlox'], K.gr(3, 5, 7), 0.4, 0.8, 200, 330, -2.55, y + 0.4);
        K.weg(
          r2p([
            [0.7, 2.9],
            [1.3, 3.9],
            [0.6, K.gr(4.6, 5.2, 6.2)],
          ]),
          0.5,
          'tritt'
        );
      },
    },
    // ================================================================ at the table ================================================================
    {
      id: 'fruehstueck',
      name: 'Frühstücksplatz in der Morgensonne',
      kurz: 'Runder Tisch in der Sonne, frische Kräuter',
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
        K.stell(['tisch-rund'], 0, 0.1, K.r(-12, 12), {
          kern: true,
          auf: [
            [WIESE, 0.04, 0.2, K.r(0, 360)],
            [['sz-fruehstueck', 'holzteller'], -0.03, -0.14, K.r(-8, 8)],
          ],
        });
        const s = (a, d, kissen, q = {}) => {
          const p = K.ring(a + K.r(-7, 7), 0.82 + K.r(0, 0.1), 0, 0.1);
          return K.stell(d, p[0], p[1], [0, 0.1], Object.assign({ auf: [[kissen, 0, 0, K.r(-4, 4), 'sitz']] }, q));
        };
        s(236, STUHL, KISSEN, { kern: true });
        s(128, STUHL, KISSEN2, { kern: true });
        // (v25-stimmig: at one table one kind of chair – every one a different one is the coffee table's idea, below)
        if (K.g > 0) s(318, STUHL, KISSEN3);
        if (K.g > 1) s(42, STUHL, KISSEN);
        K.stell(['kraeuterkisten', 'pflanzkasten-hoch'], K.gr(-1.5, -1.78, -2.15), -0.85, [0.3, 0.4]);
        K.stell(['terrakotta-gruppe', 'geranien', 'lorbeer'], K.gr(1.5, 1.8, 2.2), -0.78, [0, 0.6]);
        if (K.g > 0) K.stell(K.eins([['fasshortensie'], ['erdbeerturm']]).concat('zitrone'), 1.85, 0.95, 0);
        K.stell(['giesskanne'], K.gr(-1.2, -1.4, -1.65), 0.45, K.r(20, 120));
        if (K.g > 1) K.stell(['blumenampel', 'geranien'], -2.0, 1.45, 30);
        if (K.g > 0) K.beet(sichel(K, 2.05, 3.1, 146, 218, 0, 0), K.eins(['kraeuter', 'bauern', 'stauden']));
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
        // a long table laid for six – for twelve when it grows: two of them end to end
        const zwei = K.g > 1,
          e = zwei ? 2.42 : 1.2;
        // (short grass where one walks and sits, whatever grows around)
        K.maehen(0, -0.2, e * 2 + 3.6, K.gr(4.2, 4.8, 5));
        for (const x of zwei ? [-1.22, 1.22] : [0])
          K.stell(['tafel', 'picknicktisch'], x, K.r(-0.04, 0.04), zwei ? K.r(-1, 1) : K.r(-4, 4), { kern: true });
        if (K.g > 0) {
          K.stell(STUHL, -e - 0.45, K.r(-0.08, 0.08), [0, 0], { auf: [[KISSEN2, 0, 0, 0, 'sitz']] });
          K.stell(['holzstuhl'], e + 0.45, K.r(-0.08, 0.08), [0, 0], { auf: [[KISSEN, 0, 0, 0, 'sitz']] });
        }
        K.seil('wimpel', [
          [-e - 0.95, -1.8],
          [K.r(-0.2, 0.2), -2.05],
          [e + 0.95, -1.75],
        ]);
        // … and paper lanterns across the table
        if (K.g > 0)
          K.seil(K.eins(['lampions', 'birnen', 'lampions']), [
            [-e - 1.15, 1.75],
            [e + 0.85, -1.95],
          ]);
        K.stell(['sonnenblumen-eimer', 'pflanzkasten'], -e - 0.55, -1.05, 0);
        K.stell(['blumenkarre', 'geranien', 'pflanzkasten'], -e - 1.15, 0.95, K.r(40, 70));
        K.stell(['fasshortensie', 'lorbeer'], e + 1.05, -1.0, 0);
        K.stell(L_DREI, e + 0.75, 1.0, K.r(-40, 0));
        if (K.g > 0) K.stell(['holzbottich', 'zinkeimer'], e + 1.35, 0.25, 0);
        K.wiese(sichel(K, e + 2.0, e + K.gr(3, 3.8, 3.6), 150, 238), 'margerite');
        streu(K, ['phlox', 'sonnenhut'], K.gr(3, 5, 7), e + 1.8, e + 2.2, 60, 100);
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
        // (short grass where one walks and sits, whatever grows around)
        K.maehen(0, K.gr(0.1, 0.2, 0.8), K.gr(4, 4.6, 5.4), K.gr(3.6, 4, 5.2));
        K.wiese(sichel(K, K.gr(2.1, 2.4, 2.9), K.gr(3.8, 4.8, 6), 34, 326), K.eins(['margerite', 'bunt', 'mohn']));
        // (the one of natur-aussen is laid already: basket, bread, wine, a book)
        K.stell(['picknick', 'teppich'], 0, 0, K.r(-22, 22), { kern: true });
        K.stell(['kissen-decke', 'kissen'], 1.5, -0.35, K.r(60, 110));
        K.stell(WIESE, -1.35, 0.62, 0);
        if (K.g > 0) K.stell(['sz-gitarre', 'korb'], -1.55, -0.35, K.r(20, 60));
        if (K.g > 0) K.stell(['zinkeimer'], 1.45, 0.65, 0);
        if (K.g > 1) K.stell(['sz-wiesendecke', 'teppich'], 0.3, 2.1, K.r(160, 200));
        if (K.g > 1) K.stell(['liegestuhl'], -1.95, 1.6, [0, 0.4]);
        K.stell(L_GLAS, 0.95, 1.25, 0);
        K.weg(
          r2p([
            [0.2, K.gr(1.6, 1.7, 3.3)],
            [-0.4, K.gr(2.8, 3.1, 4.4)],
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
        K.platz(0.3, 0, K.gr(5, 5.8, 7), K.gr(3.6, 4.2, 5), K.eins(['kies', 'splitt']), 'weich', K.r(-12, 12));
        K.stell(['picknicktisch'], -0.25, 0, K.r(-8, 8), {
          kern: true,
          auf: [
            [WIESE, 0.12, 0.06, 0],
            [['schale'], -0.42, 0.12, 20],
            [['becher'], 0.52, -0.15, 70],
            [['becher'], -0.35, -0.2, 160],
            [L_GLAS, -0.9, -0.02, 0],
            [['sz-brotzeit', 'schneidebrett'], 0.95, 0.12, -15],
          ],
        });
        K.stell(['steingrill', 'grill'], K.gr(2.45, 2.7, 3.2), K.r(-0.4, 0.1), [0, 0.1], { kern: true });
        K.stell(['holzkiste'], K.gr(2.4, 2.7, 3.2), -1.55, K.r(0, 40));
        K.seil('birnen', [
          [K.gr(1.85, 2.15, 2.3), -2.05],
          [K.gr(-2.35, -2.5, -2.8), 2.2],
        ]);
        if (K.g > 1)
          K.seil('birnen', [
            [-2.6, -2.15],
            [1.9, 2.25],
          ]);
        K.stell(['fackeln', 'laterne'], K.gr(-2.35, -2.6, -3), 1.2, 70);
        if (K.g > 0) K.stell(['holzbottich', 'zinkeimer'], -2.35, -0.95, 0);
        K.stell(['sonnenblumen-eimer', 'lorbeer'], K.gr(-2.25, -2.4, -2.9), -1.75, 0);
        if (K.g > 1) K.stell(['sitzkloetze', 'hocker'], 2.1, 1.75, [0, 0]);
        if (K.g > 1) K.stell(['kesselfeuer', 'feuerschale'], 3.6, 1.9, 0);
        K.beet(
          sichel(K, K.gr(3.1, 3.5, 4.1), K.gr(3.9, 4.6, 5.3), 196, 262),
          K.eins(['kraeuter', 'praerie', 'graeser'])
        );
        streu(
          K,
          ['salbei', 'thymian', 'schnittlauch'],
          K.gr(2, 4, 5),
          K.gr(3, 3.3, 3.9),
          K.gr(3.3, 3.7, 4.3),
          105,
          140
        );
      },
    },
    {
      id: 'sueden',
      name: 'Südliche Ecke',
      kurz: 'Olive, Zitrone, Kies und eine warme Wand',
      gut: 'Ein Stück Italien an der Hauswand: Stein, der die Wärme bis in die Nacht hält, und der Duft von Thymian.',
      gruppe: 'tisch',
      sucht: 'wand',
      tief: 1.75,
      wandHin: 180,
      nah: 1,
      baue(K) {
        K.platz(0, 0.15, K.gr(3.8, 4.6, 5.8), K.gr(2.6, 3, 3.6), 'kies', K.eins(['weich', 'stein']), K.r(-5, 5));
        K.stell(['gartengarnitur', 'tisch-rund'], 0, 0.05, K.r(-9, 9), {
          kern: true,
          auf: [[['sz-wein', 'becher'], 0.02, 0.02, K.r(-20, 20)]],
        });
        K.stell(['olive'], K.gr(-1.5, -1.75, -2.2), -0.9, 0);
        K.stell(['zitrone'], K.gr(1.45, 1.75, 2.15), -0.95, 0);
        if (K.g > 0) K.stell(['feige'], -1.55, 0.75, 0);
        K.stell(['terrakotta-gruppe', 'kraeuterkisten', 'geranien'], K.gr(0.5, 0.65, 1.05), -1.15, K.r(-15, 15));
        if (K.g > 0) K.stell(['wasserschale', 'holzbottich'], 1.8, 0.7, 0);
        K.stell(L_DREI, -0.65, -1.2, K.r(-20, 20));
        K.wand(['wandlaterne'], K.r(-0.25, 0.25), 1.8);
        K.seil(K.eins(['birnen', 'punkte']), [
          [K.gr(-1.65, -1.95, -2.45), -1.6],
          [K.gr(-1.8, -2.15, -2.7), K.gr(1.35, 1.5, 1.8)],
          [K.gr(1.85, 2.2, 2.75), K.gr(1.3, 1.45, 1.75)],
          [K.gr(1.65, 2.0, 2.45), -1.6],
        ]);
        if (K.g > 1) K.wand(['wandlaterne'], 1.6, 1.8);
        K.stell(L_GLAS, 0.95, 1.05, 0);
        if (K.g > 1) K.stell(['schaukelstuhl'], 2.7, 0.3, [0, 0.4], { auf: [[KISSEN3, 0, 0.02, 0, 'sitz']] });
        streu(
          K,
          ['thymian', 'salbei', 'schafgarbe'],
          K.gr(5, 8, 11),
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
          K.gr(3.8, 4.4, 5.2),
          K.gr(3.5, 4, 4.6),
          K.eins(['splitt', 'kies', 'mulch']),
          'weich',
          K.r(-25, 25)
        );
        K.stell(['sz-kraeuterspirale', 'kraeuterkisten'], K.r(0.25, 0.45), 0.85, K.r(150, 210), { kern: true });
        K.stell(K.eins([BANK, ['steinbank', 'bank']]), -0.7, -1.15, [0.3, 0.9], {
          kern: true,
          auf: [
            [KISSEN, 0.32, 0.02, K.r(-6, 6), 'sitz'],
            [KISSEN2, -0.3, 0.02, K.r(-6, 6), 'sitz'],
          ],
        });
        K.stell(['giesskanne'], -1.3, 0.35, K.r(30, 90));
        K.stell(['zinkeimer'], 1.55, -0.35, 0);
        K.stell(['schemel', 'hocker'], 0.95, -0.95, 20, { auf: [[['sz-kraeuterkorb', 'korb'], 0, 0, 10]] });
        K.stell(L_GLAS, -0.95, 0.95, 0);
        if (K.g > 0) K.stell(L_HAKEN, 1.95, 0.65, 0);
        if (K.g > 0) K.stell(['insektenhaus', 'laterne'], -2.15, 0.15, K.r(20, 50));
        if (K.g > 1) K.stell(['kraeuterkisten'], 2.05, -1.25, [0, 0]);
        K.weg(
          r2p([
            [-0.6, -2.0],
            [-1.1, -3.1],
            [-0.5, K.gr(-4, -4.8, -6)],
          ]),
          0.5,
          'tritt'
        );
        streu(
          K,
          ['salbei', 'thymian', 'schnittlauch', 'minze', 'ringelblume'],
          K.gr(5, 8, 12),
          K.gr(2.1, 2.4, 2.8),
          K.gr(2.4, 2.9, 3.5),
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
        // m: from the middle of the arch to where the fence begins
        const m = K.breit('rosenbogen-alt', 1.8) / 2 + 0.16,
          l = K.gr(2.4, 3.6, 5.4),
          b = K.r(-0.5, 0.5),
          e = K.gr(2.6, 3.4, 4.6);
        // (short grass where one walks and sits, whatever grows around)
        K.maehen(0.6, -0.4, K.gr(4, 5.4, 7), K.gr(4, 5, 6));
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
        if (K.gibt(['rosenbogen-alt'])) K.stell(['rosenbogen-alt'], 0, 0, 0, { kern: true });
        else K.bau(['rosenbogen'], 0, 0, 0, {}, { kern: true });
        K.bau(['gartentor'], 0, 0, 0, { w: 1 }, { kern: true, los: true });
        // roses in the beds, now and then on the fence too
        const zaun = K.eins(['kastanie', 'weidenzaun', 'kastanie', 'spaltzaun']),
          pflanzung = K.eins(['rosen', 'bauern', 'rosen', 'weiss']),
          ranke = K.oft(0.6) ? 'rosen' : 'ohne';
        for (const s of [-1, 1])
          K.linie(
            'zaun-frei',
            r2p([
              [s * m, 0],
              [s * (m + l * 0.34), K.r(-0.12, 0.05)],
              [s * (m + l * 0.7), -0.25 + K.r(-0.15, 0.1)],
              [s * (m + l), -0.75 + K.r(-0.2, 0.1)],
            ]),
            0.3,
            { zaun, h: zaun === 'weidenzaun' ? 0.9 : 1.05, holz: K.eins(['neu', 'grau']), ranke }
          );
        K.stell(L_HAKEN, -m, -0.95, 90);
        K.stell(L_HAKEN, m + 0.05, -0.85, 270);
        if (K.g > 0) K.stell(BANK, 2.15, -1.35, [0, -1.6], { auf: [[KISSEN2, 0.35, 0.02, 0, 'sitz']] });
        if (K.g > 0) K.stell(['terrakotta-gruppe', 'geranien', 'lorbeer'], m + 0.7, 0.9, 180);
        for (const s of [-1, 1])
          if (K.g > 0 || s < 0)
            K.beet(K.rund(s * (m + 0.3 + l * 0.42), 0.95 + K.r(-0.1, 0.15), l * 0.78, 1.15, s * 6), pflanzung);
        for (const [x, y] of [
          [-m, 0.68],
          [m - 0.02, 0.66],
          [-m - 0.32, 0.42],
          [m + 0.3, 0.45],
        ].slice(0, K.gr(2, 3, 4)))
          K.pflanze('salbei', x, y + K.r(-0.06, 0.06));
        K.pflanze('hundsrose', -(m + l) - 0.5, -0.9);
        if (K.g > 0) K.pflanze('hundsrose', m + l + 0.5, -1.0);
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
          l = K.gr(2.1, 2.7, 3.5),
          stein = K.eins(['sand', 'kalk', 'rot', 'sand', 'schiefer']);
        K.platz(0, 0.45, K.gr(3.1, 3.6, 4.4), K.gr(2.3, 2.6, 3.1), 'platten', 'weich', K.r(-8, 8));
        // two arms of the wall in one sweep, planted, the seat between them
        for (const s of [-1, 1]) {
          const P = r2p([
            [s * 0.98, -0.82],
            [s * (0.98 + l * 0.42), -0.6 + K.r(-0.06, 0.06)],
            [s * (0.98 + l * 0.8), -0.05 + K.r(-0.08, 0.08)],
            [s * (0.98 + l), 0.55 + l * 0.12],
          ]);
          if (K.gibt(['mauer-frei']))
            K.linie(
              'mauer-frei',
              P,
              0.5,
              { mauer: stein === 'kalk' ? 'kalk' : 'trocken', stein, wuchs: 'viel', h },
              { kern: true }
            );
          else
            K.bau(
              ['trockenmauer'],
              s * (0.95 + l / 2) * 0.94,
              -0.45,
              -s * 21,
              { w: l, d: 1.1, h, bauart: 'stuetz' },
              { kern: true }
            );
        }
        K.stell(['steinbank', 'bank'], 0, -0.72, K.r(-3, 3), {
          kern: true,
          auf: [
            [KISSEN2, -0.38, 0, K.r(-8, 8), 'sitz'],
            [KISSEN3, 0.32, 0, K.r(-8, 8), 'sitz'],
          ],
        });
        K.stell(L_GLAS, -0.85, 0.35, 0);
        K.stell(L_DREI, 1.0, 0.35, K.r(-60, -20));
        if (K.g > 0) K.stell(['wasserschale', 'vogeltraenke', 'holzbottich'], -1.15, 1.25, 0);
        if (K.g > 0) K.stell(KLOTZ, 0.72, 0.95, 0, { auf: [[['sz-wein', 'becher'], 0, 0, K.r(-20, 20)]] });
        if (K.g > 1) K.stell(['terrakotta-gruppe'], 1.75, 1.35, [0, 0]);
        K.weg(
          r2p([
            [0.1, 1.95],
            [-0.4, 3.0],
            [0.3, K.gr(3.8, 4.6, 5.6)],
          ]),
          0.5,
          'tritt'
        );
        // what likes it warm: behind the wall and at its ends
        const R = [K.gr(2.1, 2.5, 3), K.gr(2.4, 2.9, 3.5)];
        streu(K, ['thymian', 'salbei', 'schafgarbe'], K.gr(5, 7, 10), R[0], R[1], 122, 238, 0, 0.75);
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
            ? K.form(
                'teich-frei',
                K.rund(0, 1.1, w, d, K.r(-14, 14), 0.12),
                { ufer: K.eins(['natur', 'wild', 'kies']) },
                0,
                true,
                { kern: true }
              )
            : K.bau(K.g ? ['teich'] : ['teich-rund'], 0, 1.1, K.r(-12, 12), { w, d }, { kern: true });
        if (!T) return;
        K.maehen(0, uy - 1, K.gr(4.6, 5.6, 6.8), 2.8);
        K.bau(
          ['holzdeck'],
          K.r(-0.3, 0.3),
          uy - 0.45,
          K.r(-7, 7),
          { w: K.gr(2, 2.4, 3), d: 1.6, h: 0.2 },
          { kern: true }
        );
        K.stell(['liegestuhl', 'lehnsessel'], -K.gr(1.75, 2.0, 2.4), uy - 0.65, [0.2, 1.4]);
        if (K.g > 0) K.stell(SESSEL, 2.15, uy - 0.8, [0, 1.3], { auf: [[KISSEN, 0, 0.02, 0, 'sitz']] });
        K.stell(KLOTZ, K.gr(-1.05, -1.35, -1.75), uy - 1.25, 0, { auf: [[['becher'], 0, 0, 30]] });
        K.stell(L_DREI, K.gr(1.45, 1.7, 2.05), uy + 0.05, [0, 1]);
        K.stell(L_HAKEN, -w / 2 - 0.75, 1.0, 0);
        if (K.g > 0) K.stell(GRAESER, w / 2 + 0.95, 0.75, 60);
        if (K.g > 1) K.stell(KUGELN, -w / 2 - 0.9, 2.3, 60);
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
        // (short grass where one walks and sits, whatever grows around)
        K.maehen(0, -0.1, K.gr(4.2, 5.2, 6.6), K.gr(3, 3.2, 3.6));
        const X = K.gr([0], [-0.68, 0.62], [-1.25, 0.04, 1.2]),
          A = K.misch([
            ['sz-bienenstock'],
            ['sz-bienenstock-ocker', 'sz-bienenstock'],
            ['sz-bienenstock-blau', 'sz-bienenstock'],
          ]);
        X.forEach((x, i) =>
          K.stell(A[i], x + K.r(-0.06, 0.06), -0.75 + [0, 0.18, -0.12][i % 3] + K.r(-0.05, 0.05), K.r(-13, 13), {
            kern: i === 0,
          })
        );
        K.stell(['insektenhaus', 'laterne'], K.gr(-1.5, -2.05, -2.65), -0.25, K.r(8, 26));
        // from the stool one watches them come home
        K.stell(['klapphocker', 'hocker'], K.gr(1.35, 1.85, 2.4), -0.95, [0.2, 0.6], {
          auf: [[KISSEN3, 0, 0, K.r(-10, 10), 'sitz']],
        });
        K.stell(KLOTZ, K.gr(1.05, 1.5, 2.05), -1.55, 0, { auf: [[['sz-smoker', 'becher'], 0, 0, K.r(0, 90)]] });
        K.stell(['vogeltraenke', 'holzbottich'], K.gr(1.45, 1.8, 2.25), 0.45, 0);
        K.stell(L_HAKEN, K.gr(1.95, 2.4, 2.95), -1.35, 0);
        // the way out stays free, then it flowers
        K.wiese(
          K.rund(K.r(-0.3, 0.3), K.gr(2.7, 3.2, 3.9), K.gr(4.4, 5.8, 7.6), K.gr(2.6, 3.3, 4.2), K.r(-10, 10)),
          'bunt'
        );
        K.beet(sichel(K, 1.75, K.gr(2.6, 3.1, 3.7), 158, 240, 0, -0.45), K.eins(['falter', 'kraeuter', 'falter']));
        streu(K, ['salbei', 'phlox', 'sonnenhut', 'schafgarbe'], K.gr(4, 6, 8), 1.6, 2.2, 258, 300);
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
        K.linie('zaun-frei', r2p([252, 218, 182, 146, 112].map(a => K.ring(a, rr * K.r(0.97, 1.04), 0, 0.05))), 0.3, {
          zaun: 'weidenzaun',
          h: r2(K.r(0.95, 1.15)),
          holz: 'grau',
        });
        K.stell(['schubkarre'], K.gr(1.2, 1.5, 1.9), 0.95, K.r(-150, -110));
        K.stell(['zinkeimer'], -K.gr(1.05, 1.35, 1.85), 0.35, 0);
        K.stell(['giesskanne'], -K.gr(0.75, 1.0, 1.4), 0.95, 60);
        if (K.g > 0) K.stell(KLOTZ, 0.3, 1.45, 0, { auf: [[['sz-kraeuterkorb', 'korb'], 0, 0, K.r(-30, 30)]] });
        if (K.g > 0) K.stell(['sonnenblumen-eimer', 'zinkeimer'], -0.45, 1.55, 0);
        if (K.g > 1) K.stell(['regentonne'], -2.05, 0.95, 0);
        streu(K, ['sonnenblume'], K.gr(4, 6, 9), rr + 0.4, rr + 0.75, 130, 236);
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
        // (short grass where one walks and sits, whatever grows around)
        K.maehen(0, 0.1, K.gr(5.2, 6.2, 7.6), K.gr(4.4, 5, 5.8));
        const w = K.gr(1.5, 1.8, 2.2);
        K.bau(['sandkasten'], K.gr(0.85, 1.05, 1.3), 0.25, K.r(-16, 16), { w, d: w }, { kern: true });
        K.stell(['sz-tipi', 'bohnentipi'], K.gr(-1.2, -1.45, -1.85), 0.35, K.r(6, 34), { kern: true });
        K.stell(['sz-sandspielzeug', 'zinkeimer'], K.gr(0.72, 0.9, 1.1), K.gr(1.5, 1.68, 1.9), K.r(-30, 30));
        K.stell(BANK, K.gr(-0.05, 0, 0.2), K.gr(-1.45, -1.65, -1.95), [0, 0.6], {
          auf: [
            [DECKE, 0.5, 0.03, K.r(-8, 8), 'sitz'],
            [KISSEN2, -0.35, 0.03, K.r(-8, 8), 'sitz'],
          ],
        });
        K.seil('wimpel', [
          [K.gr(-2.2, -2.6, -3.1), K.gr(-1.5, -1.8, -2.1)],
          [K.r(-0.1, 0.2), K.gr(-2.1, -2.4, -2.75)],
          [K.gr(2.2, 2.6, 3), K.gr(-1.6, -1.8, -2.1)],
        ]);
        if (K.g > 1)
          K.gibt(['riesenschaukel'])
            ? K.bau(['riesenschaukel'], 4.4, -0.7, 80, { w: 3.3, d: 2.6, h: 3.4 })
            : K.bau(['schaukel'], 3.7, -0.6, 78, { w: 2, d: 2.2 });
        // (v25-sinn: beside the stepping stones)
        if (K.g > 0) K.stell(['sitzkloetze', 'hocker'], -1.4, K.gr(2, 2.1, 2.3), K.r(-30, 30));
        if (K.g > 0) K.stell(L_HAKEN, 2.45, -0.95, 0);
        if (K.g > 0) K.stell(['stiefelblumen', 'zinkeimer'], -2.05, -1.35, 30);
        K.weg(
          r2p([
            [-0.2, 2.45],
            [0.2, 3.0],
            [-0.7, 3.6],
            [-0.1, K.gr(4.3, 4.9, 5.9)],
          ]),
          0.55,
          'tritt'
        );
        streu(K, ['sonnenblume'], K.gr(4, 6, 8), 2.5, 2.9, 262, 304, -0.4, 0);
        streu(K, ['walderdbeere', 'gartenerdbeere'], K.gr(4, 6, 9), 2.4, 2.9, 60, 108, 0.3, 0);
        K.pflanze('johannisbeere-rot', K.gr(2.6, 3.0, 3.5), 1.5);
        K.pflanze('himbeere-herbst', K.gr(2.8, 3.3, 3.9), 0.4);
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
        // (short grass where one walks and sits, whatever grows around)
        K.maehen(0, -0.2, K.gr(5, 5.8, 7), K.gr(4.2, 4.8, 5.8));
        K.stell(['teppich'], 0.05, -0.1, K.r(-14, 14));
        K.stell(['strohsofa', 'bank'], -0.15, K.gr(-1.25, -1.35, -1.45), K.r(-6, 6), { kern: true });
        K.stell(['klapphocker', 'hocker'], 1.1, 0.72, [-0.1, -0.7], {
          kern: true,
          auf: [[KISSEN3, 0, 0, K.r(-8, 8), 'sitz']],
        });
        K.stell(['sz-gitarre', 'korb'], 1.6, 0.05, -40);
        K.stell(['sz-notenstaender'], 0.3, 1.1, [1.05, 0.7]);
        K.stell(['holzfass'], -1.75, -0.4, 0, {
          auf: [
            [L_GLAS, -0.12, 0.06, 0],
            [['becher'], 0.16, -0.18, 40],
          ],
        });
        if (K.g > 0) K.stell(['haengesessel', 'schaukelstuhl'], -1.75, 1.15, [0.2, 0]);
        if (K.g > 1) K.stell(['strohsofa', 'bank'], 2.45, -0.85, [0, 0.2]);
        K.seil(K.eins(['lampions', 'birnen', 'lampions']), [
          [K.gr(-2.3, -2.7, -3.2), K.gr(-1.2, -1.3, -1.3)],
          [K.r(-0.1, 0.2), -2.55],
          [K.gr(2.3, 2.7, 3.7), K.gr(-1.6, -1.7, -1.9)],
        ]);
        K.stell(L_DREI, 1.45, -1.25, K.r(-30, 10));
        if (K.g > 1) K.stell(['feuerkorb', 'feuerschale'], 0.15, 2.5, 0);
        K.stell(['fackeln', 'laterne'], K.gr(-2.05, -2.5, -3), -1.75, 20);
        if (K.g > 0) K.stell(['kissen-decke', 'kissen'], -0.75, 0.62, K.r(120, 200));
        K.wiese(sichel(K, 3.0, K.gr(3.9, 4.8, 5.8), 130, 232, 0, -0.2), 'margerite');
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
        // on a floor of end grain where there is one, else on bark
        if (K.gibt(['hirnplatz']))
          K.form('hirnplatz', K.rund(0, 0.05, K.gr(3.2, 4, 4.9), K.gr(2.4, 2.8, 3.2), K.r(-6, 6), 0.1), {}, 0, true, {
            boden: true,
          });
        else K.platz(0, 0, K.gr(3.4, 4.2, 5.2), K.gr(2.5, 2.9, 3.4), 'mulch', 'weich', K.r(-6, 6));
        K.stell(['sz-hobelbank', 'pflanztisch'], 0, -0.62, K.r(-4, 4), { kern: true });
        K.stell(['sz-hackklotz', 'schemel'], K.gr(1.25, 1.55, 1.9), 0.45, K.r(-30, 30));
        K.stell(['schemel', 'hocker'], -0.45, 0.35, K.r(-30, 30), { auf: [[['becher'], 0, 0, 20]] });
        K.stell(['holzkiste'], K.gr(1.35, 1.65, 2.05), -0.85, K.r(-12, 12));
        K.stell(['werkzeugkasten'], -K.gr(1.15, 1.35, 1.7), 0.22, K.r(-30, 30));
        if (K.g > 0) K.stell(['sz-bretterstapel', 'klappkiste'], -1.95, -0.75, K.r(-8, 8));
        if (K.g > 1) K.stell(['holzfass'], 2.55, 0.0, 0);
        K.stell(['laterne'], K.gr(0.95, 1.05, 1.3), -1.1, 0);
        K.wand(['wandleuchte', 'wandlaterne'], K.r(-0.2, 0.2), 1.95);
        if (K.g > 0) K.stell(['zinkeimer'], 0.55, 1.05, 0);
        streu(
          K,
          ['minze', 'schafgarbe', 'beinwell-bocking-14'],
          K.gr(3, 5, 7),
          K.gr(1.9, 2.3, 2.8),
          K.gr(2.2, 2.6, 3.2),
          282,
          330
        );
      },
    },
    {
      id: 'boule',
      name: 'Boule unter Lichtern',
      kurz: 'Splittbahn, Bank, Wein und Salbeiduft',
      gut: 'Ein Spiel, das jeder kann, langsam genug für ein Glas Wein und spannend genug für die Revanche.',
      gruppe: 'spiel',
      sucht: 'abend',
      braucht: ['boulebahn'],
      nah: 0.7,
      baue(K) {
        const w = K.gr(3, 3.4, 4),
          l = K.gr(7, 10, 13);
        // the lane lies across the view, the table beside it, a string of lights from end to end
        K.bau(['boulebahn'], 0, w / 2 + 0.2, 90 + K.r(-3, 3), { w, d: l }, { kern: true });
        K.maehen(0, -1.1, l * 0.8, 3);
        K.stell(['tisch-rund'], K.gr(-0.5, -1.2, -1.6), -1.15, K.r(-20, 20), {
          kern: true,
          auf: [
            [['sz-wein', 'becher'], 0.02, 0.06, K.r(-30, 30)],
            [['sz-brotzeit', 'schneidebrett'], 0.0, -0.17, K.r(-12, 12)],
          ],
        });
        const s = (x, y, k) =>
          K.stell(STUHL, x, y, [K.gr(-0.5, -1.2, -1.6), -1.15], { auf: [[k, 0, 0, K.r(-4, 4), 'sitz']] });
        s(K.gr(-1.35, -2.05, -2.45), -1.35, KISSEN);
        s(K.gr(0.4, -0.35, -0.75), -1.4, KISSEN2);
        if (K.g > 0)
          K.stell(BANK, K.gr(1.4, 1.75, 2.1), -1.2, K.r(-8, 8), { auf: [[KISSEN3, 0.35, 0.03, K.r(-8, 8), 'sitz']] });
        K.stell(L_DREI, K.gr(1.45, 0.45, 0.6), K.gr(-0.9, -1.65, -1.7), K.r(-30, 30));
        K.stell(['terrakotta-gruppe', 'geranien', 'lorbeer'], -l / 2 + 0.6, -0.95, K.r(-20, 20));
        if (K.g > 0) K.stell(['olive', 'lorbeer'], l / 2 - 0.5, -0.9, 0);
        K.seil(
          K.eins(['birnen', 'lampions', 'birnen']),
          K.gr(
            [
              [-3.2, -0.45],
              [3.3, -0.5],
            ],
            [
              [-4.5, -0.45],
              [0.2, -2.35],
              [4.6, -0.5],
            ],
            [
              [-6, -0.45],
              [-2, -2.45],
              [2.4, -2.4],
              [6.1, -0.5],
            ]
          )
        );
        for (let i = 0; i < K.gr(5, 8, 11); i++)
          K.pflanze(
            i % 4 === 3 ? 'thymian' : 'salbei',
            -l / 2 + 0.7 + ((l - 1.4) * (i + K.r(0.25, 0.75))) / K.gr(5, 8, 11),
            w + 0.75 + K.r(-0.08, 0.12)
          );
      },
    },
    {
      id: 'bachspiel',
      name: 'Spielplatz am Bach',
      kurz: 'Wasserrad, Trittsteine und ein Platz zum Zusehen',
      gut: 'Staudamm bauen, Rindenboote schicken, nasse Strümpfe: die Großen sitzen daneben und haben alles im Blick.',
      gruppe: 'spiel',
      sucht: 'bach',
      braucht: ['ufer-rad', 'ufer-tritte'],
      nah: 0,
      baue(K) {
        K.maehen(0.1, 0.35, K.gr(4.2, 5, 5.8), K.gr(2.8, 3.1, 3.4));
        K.ufer(['ufer-rad'], K.gr(-0.9, -1.3, -1.8));
        K.ufer(['ufer-tritte'], K.gr(1.3, 1.7, 2.1));
        if (K.g > 1) K.ufer(['ufer-stufe'], -4.6);
        K.stell(STAMM, 0.1, -0.35, K.r(-8, 8), {
          kern: true,
          auf: [
            [DECKE, 0.5, 0, K.r(-12, 12), 'sitz'],
            [KISSEN, -0.35, 0, K.r(-20, 20), 'sitz'],
          ],
        });
        // what small engineers need
        K.stell(['zinkeimer'], -0.85, 0.75, 0);
        K.stell(['sz-sandspielzeug', 'korb'], 0.98, 0.9, K.r(-30, 30)); // (v25-sinn: beside the stepping stones)
        K.stell(['gummistiefel'], K.gr(1.45, 1.5, 1.6), -0.1, K.r(-30, 30));
        K.stell(KLOTZ, -1.35, -0.4, 0, { auf: [[['apfelschale', 'becher'], 0, 0, K.r(0, 90)]] });
        if (K.g > 0) K.stell(['sitzkloetze', 'hocker'], -2.05, 0.55, [0, 1.5]);
        K.stell(L_HAKEN, 1.85, 0.75, 0);
        if (K.g > 0) K.stell(GRAESER, -2.55, -0.65, 30);
        K.weg(
          r2p([
            [0.2, 1.35],
            [0.7, 2.3],
            [0.4, 3.1],
          ]),
          0.5,
          'tritt'
        );
        K.wiese(sichel(K, 1.7, K.gr(2.7, 3.4, 4.2), 118, 250, 0, -0.2), 'bunt');
        streu(K, ['minze', 'baerlauch', 'liebstoeckel'], K.gr(4, 6, 8), 1.6, 2.2, 60, 105);
      },
    },
  ];
  SZENEN.push(...GBSZINSELN);
  return { GRUPPEN, SZENEN, sichel, neben, kurve, streu };
})();
