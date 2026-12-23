// ===================== v27-insel: eight islands of plants that help one another (GBSZINSELN, pure) =====================
// Falko, 23.12.2026: „aus Waldgartenperspektive … wie die Pflanzen untereinander interagieren, ein Ökosystem bilden … als essbar häufig nutzbar“. An island is a
// corner like the others (gb_szenen.js lays it out, turns it, finds its place): a tree or a few shrubs in the middle or at the back, a sunny edge, a floor that
// covers the ground, and one narrow way in to where one picks and sits. Drawn by hand: every outline is a list of points, no two sides alike, half of the
// mixtures are the mirror image. The frame is the corner's: x to the right, y ahead; with sucht 'sued' ahead is south, so what grows tall stands at −y and
// shades nobody. Distances between the trees are those of grown crowns (they do not shrink with a smaller island).
// The beds' two mixtures (gb_pflanzung.js essbar, waldboden) are the layers near the ground; trees, shrubs and what one goes there for are plants of the plan.
export const GBSZINSELN = (() => {
  const r2 = v => Math.round(v * 100) / 100,
    BANK = ['stammbank', 'bank'],
    KLOTZ = ['sz-klotz', 'hocker'],
    KORB = ['sz-kraeuterkorb', 'korb'],
    LICHT = ['laterne-haken', 'laterne'];
  // the hand that sets: s how large, half of the mixtures mirrored, every point moved a little
  function hand(K, s) {
    const m = K.oft(0.5) ? 1 : -1,
      px = (x, w = 0) => r2(x * s * m + (w ? K.r(-w, w) : 0)),
      py = (y, w = 0) => r2(y * s + (w ? K.r(-w, w) : 0)),
      P = (L, w = 0.1) => L.map(p => [px(p[0], w), py(p[1], w)]);
    return {
      m,
      beet: (L, art) => K.beet(P(L), art, 'weich'),
      wiese: (L, art = 'bunt') => K.wiese(P(L, 0.15), art),
      weg: (L, b, belag) => K.weg(P(L, 0.05), b, belag),
      maehen: (x, y, w, d) => K.maehen(px(x), py(y), w * s, d * s),
      platz: (x, y, w, d, belag = 'mulch') => K.platz(px(x), py(y), w * s, d * s, belag, 'weich', K.r(-20, 20)),
      // what grows to a fixed size keeps its distance, and the island is nothing without it: fest
      baum: (id, x, y, q) => K.pflanze(id, r2(x * m), r2(y), Object.assign({ fest: true }, q)),
      setz: (id, x, y) => K.pflanze(id, px(x, 0.09), py(y, 0.09)),
      stell: (ids, x, y, w = 0, q) => K.stell(ids, px(x), py(y), Array.isArray(w) ? [px(w[0]), py(w[1])] : w * m, q),
      bau: (ids, x, y, w = 0, o, q) => K.bau(ids, px(x), py(y), Array.isArray(w) ? [px(w[0]), py(w[1])] : w * m, o, q),
      // a few of a kind strewn round a point, never at the same step
      um: (arten, n, x, y, r0, r1, a0 = 0, a1 = 360) => {
        for (let i = 0; i < n; i++) {
          const a = a0 + ((a1 - a0) * (i + K.r(0.15, 0.85))) / n,
            p = K.ring(a * m, K.r(r0, r1), px(x), py(y));
          K.pflanze(arten[i % arten.length], p[0], p[1]);
        }
      },
    };
  }
  const INSELN = [
    {
      id: 'insel-apfel',
      name: 'Apfel-Insel',
      kurz: 'Zwei Apfelbäume, darunter Beeren und Kräuter',
      gut: 'Zwei Sorten, die einander befruchten, Beeren im lichten Schatten, Beinwell zum Mulchen – und mittendrin eine Bank.',
      sucht: 'sued',
      hell: 2,
      nah: 0.2,
      baue(K) {
        const H = hand(K, K.gr(0.88, 1, 1.12));
        H.maehen(0, 1.6, K.gr(3.6, 4, 4.4), 3.6);
        // two crowns, the larger one behind to the left; what lies at their feet are two beds with a way between them
        H.beet(
          [
            [-5.4, -1.3],
            [-5.0, -3.1],
            [-3.3, -3.8],
            [-1.5, -3.3],
            [-0.9, -1.8],
            [-1.05, 0.0],
            [-1.85, 1.5],
            [-3.6, 1.9],
            [-5.1, 0.7],
          ],
          'essbar'
        );
        H.beet(
          [
            [0.9, -2.1],
            [2.5, -3.0],
            [4.5, -2.6],
            [5.6, -1.0],
            [5.2, 0.8],
            [3.5, 1.5],
            [1.85, 0.8],
            [0.8, -0.5],
          ],
          K.eins(['essbar', 'kraeuter', 'essbar', 'falter'])
        );
        H.weg(
          [
            [0.55, K.gr(3.0, 3.6, 4.4)],
            [0.15, 1.9],
            [-0.15, 0.4],
            [0.05, -1.2],
          ],
          0.52,
          'tritt'
        );
        H.stell(BANK, 0.02, -2.55, K.r(-6, 6), { kern: true });
        H.stell(KLOTZ, 1.25, -3.15, 0, { auf: [[KORB, 0, 0, K.r(-30, 30)]] });
        H.baum('apfel-rebella', -3.1, -1.6, { baum: true });
        H.baum('apfel-rewena', 3.65, -0.7, { baum: true });
        H.setz('johannisbeere-rot', -4.2, 0.95);
        H.setz('jostabeere', -2.3, 1.15);
        H.setz('himbeere-herbst', 3.5, 0.95);
        if (K.g > 0) H.setz('goumi', 5.0, -2.0);
        if (K.g > 0) H.setz('johannisbeere-rot', 4.85, 0.2);
        if (K.g > 1) H.setz('aronia', -4.95, -2.3);
        H.um(['beinwell-bocking-14'], K.gr(1, 2, 3), 3.4, -0.8, 1.3, 1.7, 200, 330);
        if (K.g > 0) H.stell(LICHT, -0.75, 2.35, 0);
        if (K.g > 0) H.bau(['nistkasten'], -5.4, -2.6, [0, 1]);
      },
    },
    {
      id: 'insel-nuss',
      name: 'Nuss-Insel',
      kurz: 'Drei Haseln im Halbrund, eine Bank darin',
      gut: 'Haselnüsse im September, Bärlauch im April, Waldmeister im Mai – und im Sommer der kühlste Sitz im Garten.',
      sucht: 'sued',
      hell: 2,
      nah: 0.1,
      baue(K) {
        const H = hand(K, K.gr(0.92, 1, 1.12)),
          r = K.gr(3.05, 3.2, 3.4);
        H.maehen(0, 1.5, 3.4, 3.4);
        // a half-moon that opens to the sun: the hazels stand in its back, their floor is a wood's
        H.beet(
          [
            [3.35, 1.4],
            [4.3, -0.4],
            [4.1, -2.6],
            [2.6, -4.1],
            [0.2, -4.7],
            [-2.3, -4.1],
            [-4.0, -2.5],
            [-4.3, -0.5],
            [-4.0, 1.0],
            [-2.9, 1.8],
            [-1.7, 1.5],
            [-1.75, 0.35],
            [-1.9, -0.9],
            [-1.3, -1.75],
            [0.1, -2.15],
            [1.4, -1.7],
            [1.95, -0.7],
            [2.15, 0.85],
          ],
          'waldboden'
        );
        H.platz(0, -0.55, 2.9, 2.3);
        H.stell(BANK, 0, -1.25, K.r(-8, 8), { kern: true });
        H.stell(['sz-klotz', 'sz-hackklotz', 'hocker'], 1.15, -0.35, 0, { auf: [[KORB, 0, 0, K.r(-30, 30)]] });
        H.weg(
          [
            [0.2, 0.75],
            [-0.3, 1.8],
            [0.25, 2.9],
            [-0.1, K.gr(3.5, 4.2, 5.0)],
          ],
          0.5,
          'tritt'
        );
        for (const a of [K.r(118, 123), K.r(183, 189), K.r(247, 253)]) {
          const p = K.ring(a, r);
          H.baum('hasel', p[0], p[1]);
        }
        // at the tips of the moon there is sun: berries
        H.setz('johannisbeere-rot', 3.2, 0.6);
        H.setz('himbeere-herbst', -3.2, 0.95);
        if (K.g > 0) H.setz('himbeere-herbst', -2.2, 1.15);
        if (K.g > 1) H.baum('kornelkirsche', 6.1, -2.3);
        if (K.g > 1) H.baum('hasel', -5.6, -3.4);
        H.um(['schluesselblume', 'lungenkraut', 'waldmeister'], K.gr(4, 6, 9), 0, 0, 2.4, 2.95, 110, 250);
        if (K.g > 0) H.stell(['insektenhaus', 'vogeltraenke'], -1.75, 2.75, 30);
        if (K.g > 0) H.bau(['laubhaufen'], 2.7, -4.9, 20, { w: 1.3, d: 1.1 });
        H.stell(LICHT, 1.75, 1.5, 0);
      },
    },
    {
      id: 'insel-beeren',
      name: 'Beeren-Saum',
      kurz: 'Ein langes Beet voller Beeren, ein Weg hindurch',
      gut: 'Von den Erdbeeren im Juni bis zu den Himbeeren im Oktober: hinten hoch, vorn niedrig, ein Weg zum Pflücken dazwischen.',
      sucht: 'sued',
      hell: 2,
      nah: 0.8,
      baue(K) {
        const H = hand(K, K.gr(0.82, 1, 1.14)),
          f = K.gr(0.82, 1, 1.14);
        H.beet(
          [
            [-5.1, -0.5],
            [-4.4, -1.9],
            [-2.3, -2.35],
            [0.1, -1.75],
            [2.4, -2.25],
            [4.5, -2.0],
            [5.2, -0.7],
            [4.2, 0.15],
            [2.3, -0.15],
            [0.1, 0.35],
            [-2.2, -0.15],
            [-4.1, 0.3],
          ],
          'essbar'
        );
        H.weg(
          [
            [-5.4, 1.25],
            [-3.2, 0.55],
            [-0.2, 1.05],
            [2.6, 0.55],
            [5.2, 1.15],
          ],
          0.8,
          'mulch'
        );
        H.beet(
          [
            [-3.5, 1.75],
            [-1.9, 1.35],
            [0.0, 1.85],
            [2.2, 1.35],
            [3.6, 1.75],
            [3.0, 2.85],
            [1.0, 3.2],
            [-1.2, 2.75],
            [-3.0, 2.8],
          ],
          'essbar'
        );
        // behind, from left to right: they grow to 1.3 to 2.2 m, a hand's breadth between them once they are grown
        const X = K.gr(
          [
            ['aronia', -3.35],
            ['goumi', -1.45],
            ['himbeere-sommer', 0.35],
            ['himbeere-herbst', 1.5],
            ['himbeere-herbst', 2.4],
            ['himbeere-herbst', 3.2],
          ],
          [
            ['aronia', -4.0],
            ['goumi', -2.0],
            ['jostabeere', -0.05],
            ['himbeere-sommer', 1.65],
            ['himbeere-sommer', 2.85],
            ['himbeere-herbst', 3.9],
            ['himbeere-herbst', 4.7],
          ],
          [
            ['felsenbirne', -5.2],
            ['aronia', -3.0],
            ['goumi', -1.0],
            ['jostabeere', 0.95],
            ['himbeere-sommer', 2.65],
            ['himbeere-sommer', 3.85],
            ['himbeere-herbst', 4.9],
            ['himbeere-herbst', 5.7],
          ]
        );
        for (const [id, x] of X) H.baum(id, x, -1.15 * f + K.r(-0.16, 0.16));
        for (const [id, x] of [
          ['johannisbeere-rot', -2.5],
          ['johannisbeere-rot', 2.6],
        ])
          H.setz(id, x, 2.1 + 0.15 * K.r(-1, 1));
        H.um(['gartenerdbeere'], K.gr(5, 7, 8), 0, 1.4, 1.25, 1.7, -78, 78);
        H.stell(KLOTZ, -4.3, 1.95, 0, { kern: true, auf: [[KORB, 0, 0, K.r(-30, 30)]] });
        H.stell(['klapphocker', 'hocker'], 4.35, 1.75, [0, 0]);
        if (K.g > 0) H.stell(['vogeltraenke', 'holzbottich'], -4.9, 2.7, 0);
        if (K.g > 0) H.stell(LICHT, 4.95, 1.95, 0);
      },
    },
    {
      id: 'insel-bach',
      name: 'Bach-Saum',
      kurz: 'Holunder, Maibeeren und Mädesüß am Wasser',
      gut: 'Was nasse Füße mag und trotzdem schmeckt: Holunderblüten, Maibeeren im Juni, Minze. Die Wurzeln halten das Ufer.',
      sucht: 'bach',
      hell: 3,
      nah: 0,
      baue(K) {
        const H = hand(K, K.gr(0.86, 1, 1.14)),
          f = K.gr(0.86, 1, 1.14);
        // two beds with a gap between them: from the stone one looks at the water. Wet to the one side …
        H.beet(
          [
            [-0.95, 1.9],
            [-1.5, 0.5],
            [-2.2, -0.9],
            [-3.5, -2.2],
            [-5.1, -1.9],
            [-5.5, -0.3],
            [-5.2, 1.4],
            [-4.1, 2.6],
            [-2.3, 2.9],
          ],
          'feucht'
        );
        // … fresh and full of mint, rhubarb, lovage to the other
        H.beet(
          [
            [1.05, 1.5],
            [1.75, 0.0],
            [3.1, -1.0],
            [4.6, -0.6],
            [5.0, 0.9],
            [3.9, 2.3],
            [2.1, 2.5],
          ],
          'essbar'
        );
        H.maehen(0, -0.5, 3, 3.4);
        H.weg(
          [
            [-0.25, K.gr(-3.0, -3.6, -4.4)],
            [0.35, -2.2],
            [-0.1, -0.9],
          ],
          0.52,
          'tritt'
        );
        H.stell(['steinbank', 'stammbank', 'bank'], 0.02, 0.15, K.r(-7, 7), { kern: true });
        H.baum('holunder', -4.15 * f, -1.0 * f);
        // (half shade under the alders: no willow, it wants the sun; the brimstone lays its eggs on nothing but this one)
        if (K.g > 0) H.baum('faulbaum', -4.25 * f, 2.05 * f);
        if (K.g > 1) H.baum('maibeere', 5.45, 2.45);
        H.setz('maibeere', 3.6, 0.95);
        H.setz('maibeere', 2.55, -0.45);
        for (const [id, x, y] of [
          ['beinwell-bocking-14', 4.55, 0.05],
          ['minze', 1.75, 1.45],
          ['minze', 2.2, 0.7],
          ['beinwell-bocking-14', 2.9, 2.0],
          ['minze', 2.35, 1.5],
        ].slice(0, K.gr(3, 5, 5)))
          H.setz(id, x, y);
        for (const [x, y] of [
          [-1.55, 1.15],
          [-1.8, 1.95],
          [-2.5, 2.35],
        ].slice(0, K.gr(1, 2, 3)))
          H.setz('maedesuess', x, y);
        H.stell(['wasserschale', 'vogeltraenke'], 1.35, -1.5, 0);
        H.stell(KLOTZ, -1.2, -0.3, 0, { auf: [[KORB, 0, 0, K.r(-30, 30)]] });
        H.stell(LICHT, -1.35, -2.0, 0);
        K.ufer(['ufer-tritte'], 0);
        if (K.g > 1) H.bau(['igelhaus'], -2.7, -1.35, [0, -3]);
      },
    },
    {
      id: 'insel-sonne',
      name: 'Sonnenlichtung',
      kurz: 'Ein Beet wie ein Hufeisen, alles in Reichweite',
      gut: 'Rhabarber, Ewiger Kohl, Guter Heinrich und Topinambur kommen jedes Jahr wieder. Von innen reicht man überall hin.',
      sucht: 'sued',
      hell: 2,
      nah: 1,
      baue(K) {
        const H = hand(K, K.gr(0.9, 1, 1.1)),
          zwei = K.g > 1;
        // the keyhole: one stands in the middle and reaches everything. Its two arms are not alike, the larger one holds what stays
        H.platz(0, 0.1, 2.3, 2.1);
        H.beet(
          [
            [-1.05, 1.75],
            [-1.4, 0.7],
            [-1.35, -0.5],
            [-0.5, -1.25],
            [0.45, -1.3],
            [1.0, -2.0],
            [0.6, -3.0],
            [-0.9, -3.25],
            [-2.6, -2.5],
            [-3.35, -0.8],
            [-3.1, 1.0],
            [-2.1, 2.3],
          ],
          'essbar'
        );
        H.beet(
          [
            [1.15, 1.5],
            [1.35, 0.4],
            [1.25, -0.55],
            [1.65, -1.6],
            [2.75, -1.5],
            [3.3, -0.1],
            [3.0, 1.5],
            [2.0, 2.15],
          ],
          'gemuese'
        );
        H.weg(
          [
            [0.0, 1.35],
            [0.3, 2.3],
            [-0.15, K.gr(3.0, 3.6, 4.3)],
          ],
          0.7,
          'mulch'
        );
        H.stell(['sz-klotz', 'klapphocker'], 0.55, -0.45, 0, { kern: true, auf: [[KORB, 0, 0, K.r(-30, 30)]] });
        H.stell(['giesskanne'], -0.6, -0.35, 70);
        // the tall ones behind, on the north side: they shade the lawn, not the herbs; the sunflowers have the flank to themselves
        H.um(['topinambur'], K.gr(3, 4, 4), 0, 0, 2.8, 3.0, 156, 218);
        for (const [x, y] of [
          [2.95, 1.05],
          [3.1, 0.15],
          [3.0, -0.75],
          [2.65, 1.9],
        ].slice(0, K.gr(2, 3, 4)))
          H.setz('sonnenblume', x, y);
        H.setz('liebstoeckel', -2.65, -1.35);
        H.setz('rhabarber', -2.6, 0.35);
        // (kale that stays for years, good King Henry, bunching onions: what a kitchen garden has without sowing)
        H.setz('ewiger-kohl', -1.45, -1.75);
        if (K.g > 0) H.setz('ewiger-kohl', -0.1, -1.95);
        H.um(['guter-heinrich', 'winterheckenzwiebel'], K.gr(2, 3, 3), 0, 0, 1.8, 2.1, 284, 326);
        if (K.g > 0) H.setz('kapuzinerkresse', -2.15, 1.85);
        H.stell(['insektenhaus', 'vogeltraenke'], 2.45, -2.75, -20);
        H.stell(LICHT, 1.15, 2.45, 0);
        if (K.g > 0) H.stell(['regentonne', 'holzfass'], -1.65, -3.95, 0);
        if (K.g > 0) H.setz('kuerbis', 3.9, -1.9);
        if (zwei) {
          H.beet(
            [
              [-4.4, 1.6],
              [-3.3, 2.5],
              [-2.4, 3.7],
              [-3.3, 4.6],
              [-4.9, 4.0],
              [-5.4, 2.6],
            ],
            'kraeuter'
          );
          H.setz('johannisbeere-rot', -4.3, 3.3);
          H.setz('johannisbeere-rot', 4.3, 1.1);
        }
      },
    },
    {
      id: 'insel-schatten',
      name: 'Waldboden unter dem Baum',
      kurz: 'Bärlauch, Farn und Walderdbeeren um den Stamm',
      gut: 'Wo der Rasen aufgibt: Bärlauch im April, Waldmeister im Mai, im Juni Walderdbeeren – und das Laub darf liegen bleiben.',
      sucht: 'baum',
      nah: 0,
      baue(K) {
        const H = hand(K, K.gr(0.84, 1, 1.16));
        // two pieces of wood's floor about the trunk, a way in between them to the bench at its foot
        H.beet(
          [
            [0.95, 1.3],
            [2.4, 1.9],
            [3.4, 0.7],
            [3.2, -1.2],
            [1.9, -2.6],
            [0.2, -2.9],
            [-0.3, -1.7],
            [0.75, -0.75],
          ],
          'waldboden'
        );
        H.beet(
          [
            [-1.35, 0.75],
            [-1.05, -0.5],
            [-1.0, -2.0],
            [-2.1, -2.6],
            [-3.3, -1.5],
            [-3.5, 0.3],
            [-2.6, 1.6],
          ],
          'waldboden'
        );
        H.weg(
          [
            [-0.35, 1.65],
            [0.15, 2.5],
            [-0.25, K.gr(3.0, 3.6, 4.4)],
          ],
          0.52,
          'tritt'
        );
        H.stell(BANK, -0.15, 0.85, K.r(-6, 6), { kern: true });
        // (no tree near: it brings one that stays small, flowers in April and has berries in June)
        K.pflanze('felsenbirne', 0, 0, { baum: true });
        // where the crown ends there is light for half the day
        H.setz('johannisbeere-rot', 2.75, 0.85);
        H.setz('jostabeere', -2.75, 0.55);
        if (K.g > 0) H.setz('johannisbeere-rot', 2.65, -1.35);
        if (K.g > 1) H.setz('aronia', -3.3, -1.9);
        // (what flowers in March, before the leaves are out)
        H.um(['lungenkraut', 'waldmeister', 'schluesselblume'], K.gr(5, 8, 12), 0, 0, 1.4, 2.3, 100, 250);
        if (K.g > 0) H.setz('straussenfarn', 1.45, -2.15);
        if (K.g > 0) H.setz('funkie', -2.35, -1.55);
        H.bau(['laubhaufen'], -1.05, -3.2, 25, { w: 1.25, d: 1.05 });
        if (K.g > 0) H.bau(['igelhaus'], 1.35, -3.35, [3, 3]);
        H.stell(['vogeltraenke', 'wasserschale'], -1.95, 2.35, 0);
        if (K.g > 0) H.stell(LICHT, 1.35, 2.35, 0);
        if (K.g > 0) H.stell(KLOTZ, 1.05, 0.9, 0, { auf: [[KORB, 0, 0, K.r(-30, 30)]] });
      },
    },
    {
      id: 'insel-hummel',
      name: 'Hummel-Insel',
      kurz: 'Blüten von Februar bis Oktober, Totholz daneben',
      gut: 'Kornelkirsche und Weide, wenn sonst nichts blüht, im Oktober noch Astern: Wer Hummeln hat, hat Äpfel und Beeren.',
      sucht: 'morgen',
      hell: 2,
      nah: 0,
      baue(K) {
        const H = hand(K, K.gr(0.86, 1, 1.14)),
          f = K.gr(0.92, 1, 1.12);
        H.beet(
          [
            [-1.0, 1.6],
            [-1.6, 0.2],
            [-1.5, -1.6],
            [-0.4, -2.7],
            [1.4, -3.0],
            [3.4, -2.3],
            [4.0, -0.7],
            [3.0, 0.1],
            [1.7, -0.9],
            [0.4, -0.7],
            [0.1, 0.6],
            [-0.2, 1.7],
          ],
          'falter'
        );
        H.wiese([
          [-2.2, 2.7],
          [-2.5, 0.8],
          [-2.4, -1.5],
          [-3.3, -2.6],
          [-4.6, -1.7],
          [-4.9, 0.4],
          [-4.0, 2.4],
        ]);
        H.maehen(1.9, 1.3, 3.6, 2.6);
        H.weg(
          [
            [1.55, 0.75],
            [1.15, 1.9],
            [1.6, K.gr(3.0, 3.5, 4.3)],
          ],
          0.52,
          'tritt'
        );
        // the first flowers of the year: at the back
        H.baum('kornelkirsche', 0.2 * f, -3.6 * f);
        if (K.g > 0) H.baum('salweide', -4.3, -3.7);
        H.setz('maibeere', 3.35, -1.35);
        H.setz('maibeere', 1.35, -2.1);
        if (K.g > 1) H.baum('felsenbirne', 5.9, -2.4);
        if (K.g > 0) H.setz('johannisbeere-gold', -0.75, -0.75);
        H.um(['lungenkraut', 'schluesselblume'], K.gr(3, 5, 7), 0.3, -1.5, 0.5, 1.1, 90, 300);
        for (const [id, x, y] of [
          ['akelei', 0.35, -1.2],
          ['narzisse', 1.5, -1.0],
          ['narzisse', -0.3, 0.2],
          ['akelei', 2.4, -1.05],
          ['narzisse', 3.05, -0.35],
          ['narzisse', 3.65, -0.45],
        ].slice(0, K.gr(3, 5, 6)))
          H.setz(id, x, y);
        H.um(['fetthenne', 'taubnessel'], K.gr(2, 3, 3), -0.65, 1.0, 0.35, 0.6, -80, 80);
        H.um(['rotklee', 'zaunwicke'], K.gr(2, 3, 5), -3.55, 1.35, 0.4, 0.95);
        H.stell(BANK, 1.75, -0.05, K.r(-7, 7), { kern: true });
        H.bau(['insektenhotel'], -0.75, 2.35, [2, 3]);
        H.stell(['wasserschale', 'vogeltraenke'], 3.05, 1.05, 0);
        H.bau(['steinhaufen'], 3.75, 2.15, K.r(-30, 30), { w: 1.3, d: 1.1 });
        H.stell(['sz-totholz', 'sz-hackklotz'], 3.0, -3.35, K.r(-14, 8));
        if (K.g > 0) H.stell(LICHT, 0.35, 2.35, 0);
      },
    },
    {
      id: 'insel-pilz',
      name: 'Pilz-Ecke im Schatten',
      kurz: 'Beimpfte Stämme zwischen Farn und Laub',
      gut: 'Austernseitlinge und Shiitake wachsen auf Buchenstämmen: einmal mit gekaufter Brut beimpft, ab dem zweiten Herbst jahrelang Ernte.',
      sucht: 'baum',
      nah: 0,
      baue(K) {
        const H = hand(K, K.gr(0.86, 1, 1.12)),
          ST = ['sz-pilzstaemme', 'sz-hackklotz']; // (gg/gg_szenen_dinge.js)
        H.beet(
          [
            [1.0, -0.6],
            [2.3, 0.2],
            [3.5, -0.5],
            [3.4, -2.1],
            [2.0, -3.1],
            [0.1, -3.2],
            [-0.7, -2.1],
            [0.1, -1.2],
          ],
          'waldboden'
        );
        H.beet(
          [
            [-1.6, 1.2],
            [-1.45, -0.2],
            [-1.9, -1.6],
            [-3.0, -1.9],
            [-3.7, -0.7],
            [-3.4, 0.9],
            [-2.5, 1.8],
          ],
          'waldboden'
        );
        // bark on the way and the place: the king stropharia lives in it
        H.platz(0.45, 1.05, 2.9, 2.1);
        H.weg(
          [
            [0.3, 1.9],
            [-0.3, 2.8],
            [0.2, K.gr(3.3, 3.9, 4.6)],
          ],
          0.75,
          'mulch'
        );
        K.pflanze('felsenbirne', 0, 0, { baum: true });
        H.stell(ST, 1.75, 1.0, K.r(-24, -8), { kern: true });
        H.stell(ST, -0.95, 1.55, K.r(20, 40));
        if (K.g > 1) H.stell(ST, 2.95, 2.0, K.r(-60, -40));
        H.stell(KLOTZ, 0.35, 0.75, 0, { auf: [[KORB, 0, 0, K.r(-30, 30)]] });
        H.stell(['giesskanne'], 0.75, 1.75, 40);
        H.bau(['laubhaufen'], -1.1, -2.75, 25, { w: 1.3, d: 1.1 });
        if (K.g > 0) H.stell(['klapphocker', 'hocker'], -0.2, 1.05, [1.7, 1]);
        H.um(['lungenkraut', 'waldmeister', 'schluesselblume'], K.gr(4, 6, 9), 0, 0, 1.5, 2.3, 110, 250);
        if (K.g > 0) H.setz('straussenfarn', 1.9, -2.3);
        H.setz('johannisbeere-rot', 2.8, -0.45);
        if (K.g > 0) H.setz('himbeere-herbst', -2.95, 0.55);
        if (K.g > 1) H.bau(['igelhaus'], 3.6, 0.6, [0, 2]);
        if (K.g > 0) H.stell(LICHT, -1.05, 2.75, 0);
      },
    },
  ];
  return INSELN.map(z => Object.assign({ gruppe: 'insel' }, z));
})();
