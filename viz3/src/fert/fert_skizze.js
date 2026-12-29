// ===================== V52: how it is built, as a drawing – clamps, bridge, frame, press, sled (FSKIZZE, pure) =====================
// Falko, 27.12.2026, 11:00: „Das müsste sowohl als Text, aber auch als Beispielzeichnung zum Aufbau nochmal irgendwie ins Spiel integriert werden“.
// Every drawing is 340 wide, its measures are those the film and the plan reckon with (fert/fert_handfraes.js, fert/fert_mod_handfraes.js), in millimetres. Classes sk-…: css/gg_werkbereich.css.
//   FSKIZZE.bild(id) → the SVG as text, '' when there is none        .unter(id) the line under it        .IDS
export const FSKIZZE = (() => {
  const { cos, sin, PI, hypot } = Math,
    f = v => +v.toFixed(1),
    pfad = Q => 'M' + Q.map(p => p.map(f).join(' ')).join('L');
  const P = (Q, c) => `<path class="${c}" d="${pfad(Q)}Z"/>`,
    R = (x, y, w, h, c, r = 0) => `<rect class="${c}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${r ? ` rx="${r}"` : ''}/>`, // prettier-ignore
    K = (x, y, r, c) => `<circle class="${c}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`,
    L = (Q, c = 'sk-l') => `<path class="${c}" d="${pfad(Q)}"/>`,
    T = (x, y, t, c = 'sk-t', a = 'start') => `<text class="${c}" x="${f(x)}" y="${f(y)}" text-anchor="${a}">${t}</text>`, // prettier-ignore
    mitte = (x, y, t, c = 'sk-t') => T(x, y, t, c, 'middle');
  // an arrow from … to
  function A(x1, y1, x2, y2, c = 'sk-pf') {
    const l = hypot(x2 - x1, y2 - y1) || 1,
      u = (x2 - x1) / l,
      v = (y2 - y1) / l;
    return L([[x1, y1], [x2 - u * 5, y2 - v * 5]], c) + `<path class="${c} voll" d="${pfad([[x2, y2], [x2 - u * 8 - v * 3.6, y2 - v * 8 + u * 3.6], [x2 - u * 8 + v * 3.6, y2 - v * 8 - u * 3.6]])}Z"/>`; // prettier-ignore
  }
  // … along an arc round x, y
  function AB(x, y, r, a0, a1, c = 'sk-pf') {
    const Q = [],
      n = 14;
    for (let i = 0; i <= n; i++) {
      const a = ((a0 + ((a1 - a0) * i) / n) * PI) / 180;
      Q.push([x + r * cos(a), y - r * sin(a)]);
    }
    const [p, q] = [Q[n - 2], Q[n]];
    return L(Q.slice(0, n), c) + A(p[0], p[1], q[0], q[1], c);
  }
  // a measure: line, two strokes, the number at its middle (seite: so far beside it)
  function M(x1, y1, x2, y2, t, seite = -5) {
    const l = hypot(x2 - x1, y2 - y1) || 1,
      u = (x2 - x1) / l,
      v = (y2 - y1) / l,
      s = (x, y) => L([[x - v * 4, y + u * 4], [x + v * 4, y - u * 4]], 'sk-m'), // prettier-ignore
      hoch = Math.abs(v) > 0.7;
    return L([[x1, y1], [x2, y2]], 'sk-m') + s(x1, y1) + s(x2, y2) + T((x1 + x2) / 2 + (hoch ? seite : 0), (y1 + y2) / 2 + (hoch ? 4 : seite), t, 'sk-z', hoch ? (seite < 0 ? 'end' : 'start') : 'middle'); // prettier-ignore
  }
  const nr = (x, y, n) => K(x, y, 9, 'sk-nr') + mitte(x, y + 4, n, 'sk-nt');
  const svg = (h, t, i) => `<svg class="sk" viewBox="0 0 340 ${h}" role="img" aria-label="${t}">${i}</svg>`;
  // an eccentric seen from above: zero its pin, the lever at the angle a (0: to the right, against the clock), s: a millimetre
  function ex(x, y, a, s, c = 'sk-holz', um = 1) {
    const Q = [],
      [r, e, h] = [25 * s, 5 * s, 85 * s];
    for (let i = 0; i <= 18; i++) {
      const w = ((28 + (304 * i) / 18) * PI) / 180;
      Q.push([r * cos(w), um * -e + r * sin(w)]);
    }
    Q.push([h - 7 * s, -um * e * 0.4 - 10 * s], [h, -um * e * 0.4 - 3 * s], [h, -um * e * 0.4 + 4 * s], [h - 7 * s, -um * e * 0.4 + 10 * s]); // prettier-ignore
    const w = (a * PI) / 180;
    return P(Q.map(([p, q]) => [x + p * cos(w) - q * sin(w), y - p * sin(w) - q * cos(w)]), c) + K(x, y, 4 * s, 'sk-stift'); // prettier-ignore
  }
  const maserung = (x, y, w, h, n = 5) => Array.from({ length: n }, (_, i) => L([[x + (w * (i + 1)) / (n + 1), y], [x + (w * (i + 1)) / (n + 1), y + h]], 'sk-fuge')).join(''); // prettier-ignore

  const B = {
    // ---------------------------------------------------------------- what holds the board ----------------------------------------------------------------
    exzenter: [
      'Oben: Beide Hebel zu, das Brett sitzt in der Ecke. Gestrichelt: offen. Unten die Maße.',
      () => {
        const s = 0.42, // px a millimetre
          x0 = 86,
          y0 = 42,
          l = 398 * s,
          b = 250 * s;
        let o = R(8, 8, 324, 172, 'sk-tisch', 4);
        // the fixed corner: behind and at the left
        o += R(x0 - 14, y0 - 24, l + 24, 22, 'sk-holz') + R(x0 - 26, y0, 24, b + 8, 'sk-holz');
        o += R(x0, y0, l, b, 'sk-brett') + maserung(x0, y0, l, b, 8);
        // in front of it and at the right
        const [vx, vy] = [x0 + l * 0.52, y0 + b + 30 * s],
          [rx, ry] = [x0 + l + 30 * s, y0 + b * 0.5];
        o += ex(vx, vy, -58, s, 'sk-geist') + ex(vx, vy, 4, s) + ex(rx, ry, -28, s, 'sk-geist', -1) + ex(rx, ry, -88, s, 'sk-holz', -1); // prettier-ignore
        o += A(vx - 4, vy - 16, vx - 4, vy - 40) + A(rx - 16, ry, rx - 40, ry);
        o += mitte(x0 + l / 2, y0 - 9, 'feste Ecke', 'sk-t') + mitte(x0 + l / 2, y0 + 34, 'Brett', 'sk-t') + T(vx + 42, vy + 7, 'Exzenter'); // prettier-ignore
        // ---- its measures, from above and from the side
        const y = 272,
          g = 1.3;
        o += T(8, 204, 'Aus 18 mm Multiplex gesägt, Maße in Millimetern', 'sk-h');
        o += ex(52, y, 0, g) + M(52 - 25 * g, y + 46, 52 + 25 * g, y + 46, 'Ø 50', 14) + M(52, y - 42, 52 + 85 * g, y - 42, '85'); // prettier-ignore
        o +=
          L(
            [
              [52, y - 38],
              [52, y - 8],
            ],
            'sk-hilf'
          ) +
          L(
            [
              [52 + 85 * g, y - 38],
              [52 + 85 * g, y - 10],
            ],
            'sk-hilf'
          );
        o += T(98, y + 32, 'Stift 8 mm,') + T(98, y + 46, '5 mm neben') + T(98, y + 60, 'der Mitte');
        // the side: nothing of it stands higher than any cutter comes down
        const X = 228;
        o += R(X, y + 28, 106, 12, 'sk-tisch') + R(X + 48, y - 12, 58, 40, 'sk-brett') + R(X + 6, y + 4, 40, 24, 'sk-holz') + R(X + 20, y - 1, 8, 41, 'sk-stahl'); // prettier-ignore
        o += M(X - 6, y + 4, X - 6, y + 28, '18') + L([[X + 46, y - 5], [X + 34, y - 5], [X + 27, y - 12], [X + 27, y - 28]], 'sk-fraes') + T(X + 4, y - 32, 'Fräser'); // prettier-ignore
        return svg(340, 'Zwei Exzenter drücken das Brett in die feste Ecke', o);
      },
    ],
    niederzug: [
      'Im Schnitt: Der Zapfen steckt im Loch, das Rändelrad schiebt die Backe schräg nach vorn und unten.',
      () => {
        const y = 118;
        let o = R(8, y, 324, 26, 'sk-tisch') + R(94, y, 20, 26, 'sk-loch') + R(96, y - 8, 16, 34, 'sk-stahl');
        o += R(196, y - 40, 128, 40, 'sk-brett') + maserung(196, y - 40, 128, 40, 5);
        o += P([[60, y - 2], [60, y - 26], [130, y - 26], [146, y - 2]], 'sk-metall') + P([[134, y - 26], [180, y - 26], [196, y - 22], [196, y - 4], [150, y - 4]], 'sk-gummi'); // prettier-ignore
        o += R(36, y - 28, 18, 28, 'sk-stahl', 2) + L([[41, y - 28], [41, y]], 'sk-l') + L([[46, y - 28], [46, y]], 'sk-l') + L([[54, y - 14], [60, y - 14]], 'sk-l'); // prettier-ignore
        o += AB(45, y - 14, 27, 125, 215) + A(202, y - 13, 232, y - 4) + M(16, y - 28, 16, y, '20', 4);
        o += T(26, 40, 'Rändelrad') + L([[45, 46], [45, y - 32]], 'sk-hilf') + T(140, 54, 'Backe aus Kunststoff') + L([[178, 60], [170, y - 22]], 'sk-hilf') + mitte(262, y - 16, 'Brett') + T(120, y + 42, 'Zapfen im 20-mm-Loch') + L([[116, y + 38], [106, y + 22]], 'sk-hilf'); // prettier-ignore
        return svg(172, 'Ein Niederzugspanner im Schnitt', o);
      },
    ],
    keile: [
      'Von oben: Ein Schlag auf den losen Keil, und beide drücken auseinander. Zum Lösen schlägt man ans dünne Ende.',
      () => {
        let o = R(8, 8, 324, 152, 'sk-tisch', 4) + R(20, 18, 214, 84, 'sk-brett') + maserung(20, 18, 214, 84, 8);
        o += P([[40, 104], [214, 104], [214, 122], [40, 112]], 'sk-holz') + P([[52, 114], [262, 126], [262, 138], [52, 138]], 'sk-holz2') + R(40, 139, 182, 16, 'sk-holz'); // prettier-ignore
        for (const x of [62, 131, 200]) o += K(x, 147, 3, 'sk-stift');
        o += A(312, 132, 268, 132) + A(130, 100, 130, 74) + mitte(127, 56, 'Brett') + T(272, 122, 'Schlag') + T(228, 154, 'Klotz, fest'); // prettier-ignore
        o += T(20, 178, 'Steigung 1 zu 8: auf 20 cm Länge 25 mm', 'sk-z');
        return svg(186, 'Zwei Keile gegen einen festen Klotz', o);
      },
    ],
    tnut: [
      'Im Schnitt: Der Kopf der Schraube läuft in der Schiene. Handrad zu, dann erst den Exzenter schwenken.',
      () => {
        const y = 112;
        let o = R(8, y, 324, 34, 'sk-tisch') + R(200, y - 40, 124, 40, 'sk-brett') + maserung(200, y - 40, 124, 40, 5);
        o += P([[96, y], [134, y], [134, y + 18], [96, y + 18]], 'sk-metall') + P([[111, y], [119, y], [119, y + 6], [127, y + 6], [127, y + 14], [103, y + 14], [103, y + 6], [111, y + 6]], 'sk-loch'); // prettier-ignore
        o += R(104, y + 7, 22, 6, 'sk-stahl') + R(112, y - 34, 6, 42, 'sk-stahl') + R(66, y - 18, 134, 16, 'sk-holz') + R(98, y - 34, 34, 14, 'sk-gummi', 3) + R(158, y - 26, 40, 8, 'sk-holz2') + R(168, y - 30, 5, 28, 'sk-stahl'); // prettier-ignore
        o += A(184, y - 34, 216, y - 34) + A(66, y - 28, 40, y - 28) + A(40, y - 28, 66, y - 28);
        o += T(14, y - 38, 'verschieben') + T(94, y - 44, 'Handrad') + T(140, y + 30, 'T-Nut-Schiene') + mitte(266, y - 16, 'Brett') + T(150, 40, 'Exzenter auf dem Schieber') + L([[186, 46], [180, y - 28]], 'sk-hilf'); // prettier-ignore
        return svg(162, 'Ein Schieber in der T-Nut-Schiene', o);
      },
    ],
    band: [
      'Im Schnitt, die Dicken übertrieben: Krepp klebt am Holz, der Kleber nur am Krepp. So geht alles ohne Rest wieder ab.',
      () => {
        let o = R(40, 14, 260, 50, 'sk-brett') + maserung(40, 14, 260, 50, 9) + R(8, 104, 324, 30, 'sk-tisch');
        for (const x of [66, 156, 246]) o += R(x, 65, 34, 8, 'sk-band') + R(x, 95, 34, 8, 'sk-band') + P([[x + 6, 95], [x + 11, 74], [x + 23, 74], [x + 28, 95]], 'sk-leim'); // prettier-ignore
        o +=
          mitte(170, 44, 'Brett') +
          mitte(170, 124, 'Tisch') +
          T(194, 78, 'Krepp') +
          L(
            [
              [193, 76],
              [186, 70],
            ],
            'sk-hilf'
          ) +
          T(104, 92, 'Kleber') +
          L(
            [
              [142, 89],
              [164, 86],
            ],
            'sk-hilf'
          );
        return svg(142, 'Kreppband und Sekundenkleber zwischen Brett und Tisch', o);
      },
    ],
    vakuum: [
      'Im Schnitt: Die Dichtschnur hält den Rand. Durch die offenen Poren des Stirnholzes strömt trotzdem Luft nach.',
      () => {
        let o = R(50, 40, 240, 40, 'sk-brett') + R(30, 84, 280, 22, 'sk-metall') + R(8, 106, 324, 20, 'sk-tisch') + R(66, 80, 208, 4, 'sk-loch'); // prettier-ignore
        for (let x = 60; x < 286; x += 9)
          o += L(
            [
              [x, 41],
              [x, 79],
            ],
            'sk-pore'
          );
        o +=
          K(60, 82, 4, 'sk-gummi') + K(280, 82, 4, 'sk-gummi') + R(162, 84, 16, 46, 'sk-loch') + A(170, 100, 170, 142);
        for (const x of [70, 96, 244, 270]) o += A(x, 14, x, 40);
        o +=
          mitte(170, 28, 'Luft durch die Poren') +
          T(182, 146, 'zur Pumpe') +
          T(6, 72, 'Schnur') +
          L(
            [
              [42, 74],
              [56, 80],
            ],
            'sk-hilf'
          );
        return svg(154, 'Warum Vakuum an Stirnholz schlecht hält', o);
      },
    ],
    // ---------------------------------------------------------------- the routing place ----------------------------------------------------------------
    fraesplatz: [
      '1 feste Ecke · 2 Exzenter · 3 Löcher für die anderen Größen · 4 Schienen für die Brücke · 5 Platz der Fräsen · 6 Rahmen für die Rille · 7 Galgen mit Schlauch',
      () => {
        // (the frame of fert/fert_handfraes.js seen from where one stands: +x to the left)
        const s = 0.196,
          x = v => 170 - v * s,
          y = v => 88 + v * s;
        let o = R(8, 12, 324, 150, 'sk-tisch', 4);
        const l = 398,
          b = 250;
        // rails behind and before it, the bridge in its waiting place at the right
        o += R(x(250) - 6, y(-300) - 3, 204, 6, 'sk-metall') + R(x(250) - 6, y(300) - 3, 204, 6, 'sk-metall') + R(x(-530) - 22, y(-300) - 4, 44, 126, 'sk-geist'); // prettier-ignore
        o += R(x(250), y(-150), l * s, b * s, 'sk-brett') + maserung(x(250), y(-150), l * s, b * s, 6);
        o += R(x(250) - 2, y(-150) - 12, l * s + 6, 11, 'sk-holz') + R(x(250) - 13, y(-150), 11, b * s + 6, 'sk-holz');
        const vx = x(250 - l / 2),
          vy = y(-150 + b + 30),
          rx = x(250 - l - 30),
          ry = y(-150 + b * 0.52);
        o += ex(vx, vy, 4, s) + ex(rx, ry, -88, s, 'sk-holz', -1);
        for (const [q, w] of [[298, 198], [498, 300]]) o += K(x(250 - q / 2), y(-150 + w + 30), 1.8, 'sk-stift') + K(x(250 - q - 30), y(-150 + w * 0.52), 1.8, 'sk-stift'); // prettier-ignore
        for (const q of [32, 62, 92])
          o += K(24 + 4, 28 + q * 0.95, 10, 'sk-gummi') + K(28, 28 + q * 0.95, 4, 'sk-metall');
        o +=
          L(
            [
              [60, 16],
              [96, 16],
              [110, 52],
            ],
            'sk-schlauch'
          ) + R(14, 118, 32, 26, 'sk-geist');
        o += nr(x(250) - 7, y(-150) - 6, 1) + nr(vx - 15, vy + 4, 2) + nr(x(250 - 249) + 14, y(-150 + 330) + 2, 3) + nr(x(250) + 118, y(-300), 4) + nr(46, 52, 5) + nr(54, 134, 6) + nr(76, 28, 7); // prettier-ignore
        o += mitte(x(-530), y(-300) + 60, 'Brücke') + mitte(x(-530), y(-300) + 74, 'wartet') + mitte(170, 178, 'Hier steht ihr', 'sk-t') + M(8, 192, 332, 192, '160 cm', 15); // prettier-ignore
        return svg(216, 'Der Fräsplatz von oben', o);
      },
    ],
    bruecke: [
      'Von vorn: Die Fräse gleitet auf zwei Stangen quer über das Brett, die Stangen fahren auf den Schienen längs.',
      () => {
        const y = 150;
        let o = R(8, y, 324, 16, 'sk-tisch') + R(70, y - 40, 200, 40, 'sk-brett') + R(70, y - 44, 200, 4, 'sk-roh') + maserung(70, y - 40, 200, 40, 7); // prettier-ignore
        o +=
          R(26, y - 62, 18, 62, 'sk-holz') + R(296, y - 62, 18, 62, 'sk-holz') + R(20, y - 70, 300, 8, 'sk-stahl', 3);
        o += R(128, y - 80, 84, 10, 'sk-acryl') + R(142, y - 134, 56, 54, 'sk-masch', 8) + R(158, y - 148, 24, 14, 'sk-masch', 4) + R(118, y - 120, 24, 10, 'sk-gummi', 4) + R(198, y - 120, 24, 10, 'sk-gummi', 4); // prettier-ignore
        o +=
          R(167, y - 80, 6, 26, 'sk-stahl') +
          P(
            [
              [150, y - 54],
              [190, y - 54],
              [190, y - 42],
              [150, y - 42],
            ],
            'sk-fraes'
          );
        o += A(222, y - 92, 262, y - 92) + A(118, y - 92, 78, y - 92);
        o += M(60, y - 62, 60, y - 44, '3') + T(228, 26, 'Fräse') + T(228, 40, 'im Schlitten') + T(20, y - 78, 'Stange') + T(276, y - 6, '', 'sk-t') + mitte(170, y - 14, 'Brett, Oberseite roh') + T(8, y + 32, 'Schiene, links und rechts genau gleich hoch') + L([[34, y + 22], [35, y + 2]], 'sk-hilf'); // prettier-ignore
        return svg(192, 'Die Fräsbrücke von vorn', o);
      },
    ],
    rahmen: [
      'Im Schnitt: Der Rahmen fällt mit seinen Leisten über das Brett. Die Kopierhülse läuft an seinem Innenrand entlang.',
      () => {
        const y = 130;
        let o = R(8, y, 324, 14, 'sk-tisch') + R(74, y - 42, 258, 42, 'sk-brett') + maserung(74, y - 42, 258, 42, 7);
        o += R(48, y - 56, 78, 14, 'sk-holz') + R(58, y - 42, 15, 14, 'sk-holz2') + R(36, y - 66, 250, 10, 'sk-acryl');
        o += R(127, y - 57, 8, 14, 'sk-stahl') + R(165, y - 57, 8, 14, 'sk-stahl') + R(146, y - 86, 8, 40, 'sk-stahl') + `<path class="sk-fraes" d="M138 ${y - 46}h24v6a12 12 0 0 1 -24 0z"/>`; // prettier-ignore
        o += R(118, y - 118, 64, 52, 'sk-masch', 8) + mitte(150, y - 88, 'Fräse', 'sk-th');
        o += M(127, y + 30, 173, y + 30, 'Ø 30', 14) + L([[127, y + 26], [127, y - 42]], 'sk-hilf') + L([[173, y + 26], [173, y - 42]], 'sk-hilf'); // prettier-ignore
        o += T(200, y - 74, 'breite Platte, 33 cm') + T(8, y - 74, 'Rahmen') + L([[30, y - 70], [54, y - 52]], 'sk-hilf') + T(8, y - 14, 'Leiste') + L([[42, y - 18], [62, y - 32]], 'sk-hilf') + mitte(250, y - 16, 'Brett') + T(186, y + 30, 'Kopierhülse'); // prettier-ignore
        return svg(186, 'Rahmen, Kopierhülse und Fräser im Schnitt', o);
      },
    ],
    // ---------------------------------------------------------------- the block ----------------------------------------------------------------
    vnut: [
      'Die Nut ist so breit, dass nach dem Sägeschnitt auf beiden Seiten 3 mm Fase bleiben.',
      () => {
        const x = 26,
          w = 190,
          h = 44,
          n = 3,
          t = 7;
        const Q = [[x, 14]],
          Z = [[x + w, 14]];
        for (let i = 1; i < n; i++) {
          const y = 14 + i * h;
          Q.push([x, y - t], [x + t, y], [x, y + t]);
          Z.push([x + w, y - t], [x + w - t, y], [x + w, y + t]);
        }
        Q.push([x, 14 + n * h]);
        Z.push([x + w, 14 + n * h]);
        let o = P([...Q, ...Z.reverse()], 'sk-brett');
        for (let i = 1; i < 11; i++)
          o += L(
            [
              [x + (i * w) / 11, 16],
              [x + (i * w) / 11, 12 + n * h],
            ],
            'sk-fuge'
          ); // (the glued panels stand upright in it)
        const y = 14 + h;
        o +=
          L(
            [
              [x - 14, y],
              [x + w + 22, y],
            ],
            'sk-band-saege'
          ) +
          A(x + w + 46, y, x + w + 24, y) +
          T(x + w + 26, y - 10, 'Sägeband');
        o += mitte(x + w / 2, y - 18, 'Brett 1') + mitte(x + w / 2, y + 26, 'Brett 2') + mitte(x + w / 2, y + 70, 'Brett 3') + P([[x + w - 2, y + h], [x + w + 24, y + h - 13], [x + w + 24, y + h + 13]], 'sk-fraes') + T(x + w + 28, y + h + 5, 'V-Fräser, 90°'); // prettier-ignore
        return svg(160, 'V-Nuten rund um den Block', o);
      },
    ],
    block: [
      'Links roh aus der Presse: Platten und Leim stehen über. Rechts gehobelt: Jedes Brett hat fertige Seiten.',
      () => {
        let o = '';
        for (let i = 0; i < 7; i++) {
          const d = [0, 4, -2, 5, 1, -3, 3][i];
          o += R(18 + i * 17, 34 - d, 17, 92 + d + [2, 0, 4, 1, 5, 0, 3][i], 'sk-brett');
        }
        for (let i = 1; i < 7; i++) o += K(18 + i * 17, 33, 2.4, 'sk-leim');
        o += R(204, 34, 119, 92, 'sk-brett') + maserung(204, 34, 119, 92, 6);
        o += A(148, 80, 192, 80) + P([[218, 12], [262, 12], [272, 32], [210, 32]], 'sk-masch') + A(276, 22, 312, 22) + T(148, 70, 'Hobel'); // prettier-ignore
        o += mitte(78, 146, 'roh') + mitte(264, 146, 'eben und im Winkel');
        return svg(156, 'Der Block vor und nach dem Hobeln', o);
      },
    ],
    presse: [
      'Unten und oben kräftige Balken, dazwischen Gewindestangen. Die Muttern zieht ihr über Kreuz an, bis überall Leim austritt.',
      () => {
        let o = R(24, 128, 292, 20, 'sk-holz') + R(24, 20, 292, 20, 'sk-holz') + R(60, 40, 220, 10, 'sk-holz2') + R(60, 118, 220, 10, 'sk-holz2'); // prettier-ignore
        for (let i = 0; i < 9; i++) o += R(64, 50 + i * 7.55, 212, 7.55, 'sk-brett');
        for (const x of [38, 296]) o += R(x, 8, 6, 152, 'sk-stahl') + R(x - 6, 12, 18, 8, 'sk-metall') + R(x - 6, 148, 18, 8, 'sk-metall'); // prettier-ignore
        for (const x of [90, 135, 180, 225, 262]) o += A(x, 52, x, 66);
        o += mitte(170, 96, 'Platten mit Leim') + mitte(170, 34, 'Balken') + T(24, 176, 'Gewindestange M12, Mutter mit Scheibe') + L([[41, 166], [41, 158]], 'sk-hilf'); // prettier-ignore
        return svg(184, 'Der Pressrahmen von vorn', o);
      },
    ],
    klotz: [
      'Die Schrauben greifen höchstens 1,5 cm in den Rest. Das Band bleibt immer darüber.',
      () => {
        const y = 140;
        let o = R(8, y, 324, 10, 'sk-tisch') + R(90, y - 60, 150, 60, 'sk-holz2') + R(90, y - 108, 150, 48, 'sk-brett') + maserung(90, y - 108, 150, 48, 7); // prettier-ignore
        for (const x of [116, 208]) o += R(x, y - 72, 5, 60, 'sk-stahl') + R(x - 4, y - 14, 13, 6, 'sk-stahl');
        o += L([[60, y - 84], [270, y - 84]], 'sk-band-saege') + A(296, y - 84, 274, y - 84) + T(276, y - 92, 'Band') + M(76, y - 72, 76, y - 60, '15') + mitte(165, y - 28, 'Klotz, 10 cm') + mitte(165, y - 92, 'Rest'); // prettier-ignore
        o += R(20, y - 34, 20, 34, 'sk-metall') + R(292, y - 34, 20, 34, 'sk-metall') + mitte(30, y + 24, 'Schiene') + mitte(302, y + 24, 'Schiene'); // prettier-ignore
        return svg(172, 'Der Rest des Blocks auf einem Klotz', o);
      },
    ],
    ganz: [
      'Oben eine Scheibe vom 60er Block mit dem Schnitt, darunter das Brett aus fünf Streifen, jeder zweite umgedreht.',
      () => {
        const x = 40,
          y = 26,
          k = 4, // a centimetre
          h = 74;
        let o = R(x, y, 49.5 * k, h, 'sk-brett') + maserung(x, y, 49.5 * k, h, 9) + R(x + 49.8 * k, y, 10 * k, h, 'sk-holz2') + maserung(x + 49.8 * k, y, 10 * k, h, 9); // prettier-ignore
        o += L([[x + 49.65 * k, y - 8], [x + 49.65 * k, y + h + 8]], 'sk-band-saege') + mitte(x + 24.75 * k, y - 8, '49,5 cm') + mitte(x + 55 * k, y - 8, '10 cm') + T(x + 60.6 * k, y + h / 2, '30', 'sk-z'); // prettier-ignore
        for (let i = 0; i < 5; i++) o += R(x + i * 10 * k, y + h + 34, 10 * k, h, 'sk-holz2') + maserung(x + i * 10 * k, y + h + 34 + (i % 2 ? 4 : 0), 10 * k, h - (i % 2 ? 8 : 0), i % 2 ? 7 : 9); // prettier-ignore
        for (const i of [1, 3]) o += A(x + (i * 10 + 5) * k, y + h + 66, x + (i * 10 + 5) * k, y + h + 50) + A(x + (i * 10 + 5) * k, y + h + 76, x + (i * 10 + 5) * k, y + h + 92); // prettier-ignore
        o +=
          A(x + 55 * k, y + h + 10, x + 51.5 * k, y + h + 40) +
          mitte(x + 25 * k, y + 2 * h + 50, 'Fünf Streifen, vier Fugen');
        return svg(y + 2 * h + 62, 'Scheibe teilen und Streifen verkleben', o);
      },
    ],
    schraeg: [
      'Das Blatt steht auf 45 Grad. Die Lade läuft in der Nut des Sägetischs, das Brett liegt darauf mit der Unterseite nach unten.',
      () => {
        const y = 104;
        let o = R(8, y, 324, 14, 'sk-metall') + R(80, y, 14, 7, 'sk-loch') + R(81, y - 1, 12, 7, 'sk-holz2');
        o += R(40, y - 12, 172, 12, 'sk-holz') + R(56, y - 52, 156, 40, 'sk-brett') + maserung(56, y - 52, 156, 40, 6);
        o += P([[168, y + 44], [172, y + 48], [236, y - 16], [232, y - 20]], 'sk-saege') + P([[212, y], [212, y - 12], [200, y - 12]], 'sk-tisch'); // prettier-ignore
        o += R(56, y - 78, 16, 26, 'sk-gummi', 6) + R(150, y - 78, 16, 26, 'sk-gummi', 6) + `<path class="sk-m" d="M214 ${y + 2}a26 26 0 0 0 -8 -20"/>` + T(238, y - 26, '45°', 'sk-z'); // prettier-ignore
        o += T(14, y - 58, 'Griff') + mitte(126, y - 28, 'Brett') + T(40, y + 34, 'Leiste in der Nut') + L([[84, y + 24], [87, y + 9]], 'sk-hilf') + T(214, y + 36, 'Sägeblatt'); // prettier-ignore
        return svg(160, 'Die Lade für die Schweizer Kante', o);
      },
    ],
  };
  return { IDS: Object.keys(B), bild: id => (B[id] ? B[id][1]() : ''), unter: id => (B[id] ? B[id][0] : '') };
})();
if (typeof window !== 'undefined') window.FSKIZZE = FSKIZZE;
