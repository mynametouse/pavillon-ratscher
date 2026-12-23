// ===================== natur versorgung: plain stand-ins for the kinds of devices the steps need (VSGRUND, pure) =====================
// The steps of the tool (vs/vs_stufen.js) ask the catalogue for kinds (`art`). What the three trades bring themselves comes from them; only a kind that none of
// them has gets its plain device from here (gb_mehr_versorgung.js leaves out the others), so that no step ever lacks a part. Values are assumptions.
export const VSGRUND = (() => {
  // id, trade, kind, name, size, values, connections, price, list row, text, the four short sentences of its installation
  const L = [
    [
      'speicher',
      'strom',
      'speicher',
      'Speicher mit Wechselrichter',
      [0.6, 0.3, 1.1],
      { kwh: 5, dod: 0.9, eta: 0.88, pv: 4000, ac: 3600, spitze: 7000, leer: 12 },
      [
        ['pv', 'pv', true, 4000],
        ['ac', 'ac230', false, 3600],
        ['dc', 'dc48', false, 5000],
      ],
      2400,
      'LiFePO4-Akku, Laderegler und Wechselrichter an einer Wand. Trägt ein kleines Haus.',
      'stahl',
    ],
    [
      'pumpe',
      'wasser',
      'pumpe',
      'Brunnenpumpe, frostsicher',
      [0.6, 0.6, 0.5],
      { lh: 900, W: 350, anlauf: 700, frost: true },
      [
        ['ab', 'kalt', false, 900],
        ['strom', 'ac230', true, 350],
      ],
      690,
      'Hängt unten im Brunnen, wo es nie friert. Das Rohr geht in 1 m Tiefe zum Haus.',
      'platte',
    ],
    [
      'filter',
      'wasser',
      'filter',
      'Filter für Trinkwasser',
      [0.5, 0.35, 0.6],
      { lTag: 60 },
      [
        ['zu', 'kalt', true, 300],
        ['ab', 'trink', false, 300],
      ],
      420,
      'Sediment, Aktivkohle und Ultrafiltration hintereinander. Vorher kommt eine Probe ins Labor.',
      'stahl',
    ],
    [
      'dusche',
      'wasser',
      'dusche',
      'Dusche',
      [0.9, 0.9, 2.1],
      {},
      [
        ['warm', 'warm', true, 600],
        ['ab', 'ab', false, 600],
      ],
      380,
      'Duschwanne, Vorhang und ein Sparkopf mit 6 Litern in der Minute.',
      'tasse',
    ],
    [
      'boiler',
      'wasser',
      'boiler',
      'Warmwasser am Ofen',
      [0.5, 0.45, 1.3],
      { lTag: 120 },
      [
        ['zu', 'kalt', true, 600],
        ['ab', 'warm', false, 600],
      ],
      750,
      'Ein kleiner Speicher, den der Ofen im Winter und eine Solarmatte im Sommer erwärmen.',
      'stahl',
    ],
    [
      'toilette',
      'wasser',
      'toilette',
      'Trenntoilette',
      [0.6, 0.65, 0.5],
      {},
      [],
      620,
      'Braucht kein Wasser und riecht nicht, weil Flüssiges und Festes getrennt bleiben.',
      'tasse',
    ],
    [
      'klaer',
      'wasser',
      'klaer',
      'Pflanzenbeet für Waschwasser',
      [2, 1.5, 0.6],
      {},
      [['zu', 'ab', true, 600]],
      480,
      'Schilf und Kies reinigen Wasser aus Dusche und Spüle. Vorher die Wasserbehörde fragen.',
      'kies',
    ],
    [
      'daemmung',
      'waerme',
      'daemmung',
      'Dämmung für das Haus',
      [1.2, 0.4, 0.9],
      { u: { wand: 0.35, dach: 0.25, boden: 0.4, fenster: 1.6, luft: 0.5 } },
      [],
      2600,
      'Holzfaser in Wand, Dach und Boden, dazu dichte Fugen. Der Stapel zeigt, wie viel es ist.',
      'daemmung',
    ],
    [
      'melder',
      'waerme',
      'melder',
      'Melder für Rauch und Kohlenmonoxid',
      [0.4, 0.4, 0.3],
      {},
      [],
      55,
      'Kohlenmonoxid sieht und riecht man nicht. Der Melder hängt in jedem Raum mit Ofen.',
      'tasse',
    ],
  ];
  const GR = { strom: 'Strom', wasser: 'Wasser', waerme: 'Wärme' };
  const typen = (H, FEST) =>
    L.map(([k, gewerk, art, name, [w, d, h], werte, an, eur, text]) => ({
      id: 'vg-' + k,
      name,
      gruppe: GR[gewerk],
      kind: 'klein',
      text,
      def: H({ w, d, h }),
      gr: [['wie gezeichnet', w, d]],
      lim: { w: [w, w], d: [d, d], h: [h, h] },
      fest: FEST,
      vs: {
        gewerk,
        art,
        grund: true,
        eur,
        w: werte,
        anschl: an.map(([id, netz, ein, max], i) => ({
          id,
          netz,
          ein,
          max,
          p: [(i - (an.length - 1) / 2) * 0.12, d / 2, 0.3],
        })),
        phasen: [
          [
            'Vorbereiten',
            'Vorbereiten',
            'Den Platz ausmessen, die Befestigung setzen und die Anschlüsse bis hierher führen, bevor das Gerät kommt.',
          ],
          [
            'Einbauen',
            'Einbauen',
            'Das Gerät hinstellen oder anschrauben, anschließen und eine Stunde lang ansehen, ob alles dicht und fest ist.',
          ],
        ],
        schritte: [
          {
            ph: 0,
            titel: 'Platz festlegen',
            was: 'Ausmessen, ob das Gerät hineinpasst, und den Weg der Leitung ansehen.',
            achten: 'Vorn bleibt genug Platz, um später daran zu arbeiten.',
            fehler: 'Den Platz erst suchen, wenn das Gerät schon da ist.',
            werkzeug: ['Maßband'],
            minuten: 15,
          },
          {
            ph: 1,
            titel: 'Unterlage setzen',
            was: 'Die Unterlage oder Halterung anbringen.',
            achten: 'Die Wasserwaage liegt gerade.',
            fehler: 'In dünne Bretter schrauben, wo kein Ständer dahinter ist.',
            werkzeug: ['Wasserwaage', 'Akkuschrauber'],
            minuten: 40,
            teile: ['Halterung'],
          },
          {
            ph: 2,
            titel: 'Gerät einbauen',
            was: 'Zu zweit aufsetzen und festmachen.',
            achten: 'Nichts wackelt.',
            fehler: 'Am Anschluss statt am Gehäuse heben.',
            werkzeug: ['Akkuschrauber'],
            minuten: 40,
            teile: ['Gerät'],
          },
          {
            ph: 2,
            titel: 'Anschließen und prüfen',
            was: 'Anschließen, einschalten oder aufdrehen und dabeibleiben.',
            achten: 'Nach einer Stunde ist alles trocken, fest und handwarm.',
            fehler: 'Gleich danach nach Hause fahren.',
            werkzeug: ['Lampe'],
            minuten: 30,
          },
        ],
      },
    }));
  const klein = {};
  for (const [k, , art, name, [w, d, h], , , , , m] of L)
    klein['vg-' + k] = (K, T0, o, B) => {
      const x = w / 2,
        y = d / 2;
      K.phase(1);
      K.teil('Halterung');
      K.box('holz', -x, x, -y, y, 0, 0.04, 'x');
      K.phase(2);
      K.teil('Gerät');
      if (art === 'dusche') {
        K.box('tasse', -x, x, -y, y, 0.04, 0.12, 'x');
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
        ])
          K.box(
            'stahl',
            a * (x - 0.02) - 0.015,
            a * (x - 0.02) + 0.015,
            b * (y - 0.02) - 0.015,
            b * (y - 0.02) + 0.015,
            0.12,
            h,
            'z'
          );
        K.box('tasse', -x, x, -y, -y + 0.01, 0.12, h, 'z');
        K.pipe('stahl', 'y', [0, -y + 0.18, h - 0.1], 0.34, 0.012);
        K.pipe('stahl', 'z', [0, -y + 0.34, h - 0.13], 0.05, 0.02, { r2: 0.07, cap: true });
      } else if (art === 'klaer') {
        K.box('erde', -x + 0.05, x - 0.05, -y + 0.05, y - 0.05, 0.04, 0.12, 'x');
        K.box('kies', -x + 0.05, x - 0.05, -y + 0.05, y - 0.05, 0.12, 0.2, 'x');
        for (let i = 0; i < 46; i++) {
          const a = -x + 0.15 + ((i * 0.618) % 1) * (w - 0.3),
            b = -y + 0.15 + ((i * 0.377 + 0.2) % 1) * (d - 0.3),
            hh = 0.55 + ((i * 0.77) % 1) * 0.5;
          K.stab('halm', [a, b, 0.2], [a + 0.05, b + 0.03, 0.2 + hh], [0.012, 0.012]);
        }
      } else if (art === 'daemmung')
        for (let i = 0; i < 6; i++)
          K.box(m, -x + 0.02, x - 0.02, -y + 0.02, y - 0.02, 0.04 + i * 0.14, 0.17 + i * 0.14, 'x');
      else {
        K.box(m, -x + 0.02, x - 0.02, -y + 0.02, y - 0.03, 0.04, h, 'z');
        K.box('sack', -x + 0.06, x - 0.06, y - 0.03, y - 0.02, h * 0.55, h * 0.8, 'x');
        for (const s of [-1, 1]) K.pipe('sack', 'y', [s * 0.08, y - 0.015, 0.2], 0.03, 0.018, { cap: true });
      }
      K.col(-x, x, -y, y, 0, h);
      K.phase(1);
      K.fl('Versorgung', 'Befestigung und Kleinteile', 1, 'Satz');
      K.phase(2);
      K.fl('Versorgung', name + ' (Annahme)', 1, 'Stück');
      B.top = art === 'klaer' ? 1.3 : h;
    };
  const material = L.map(e => [e[3], e[7], 'Stück']).concat([['Befestigung und Kleinteile', 20, 'Satz']]);
  return { typen, klein, material };
})();
