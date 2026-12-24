// ===================== V28: from the glued panels to the blanks (FBLOCK, pure) =====================
// Falko, 23.12.2026, 22:08: how the boards are really made. Panels of glued oak from the store, 18 mm thick and 80 cm long, are laid flat upon one another with
// wood glue and clamped. The block is set upright into the band sawmill by two people: first a thin slice off the top so that it is straight, then blank after
// blank from above, each 3 mm thicker than the board. End grain lies on top of every one of them. The sides are trimmed on the table saw today, by the router
// tomorrow; last before the oil the sanded board goes over night into a box with ammonia water.
// Millimetres, minutes, grams; nothing here knows the page.
//   FBLOCK.PLATTE .SAEGE .GROESSEN      the panels, the cuts, the three boards of the shop (finished measures)
//   FBLOCK.passend(l, b)     how the panels lie for a board: { quer, w: breadth of the panels, n: layers, l, b: the board it really becomes, rl, rb: the blank }
//   FBLOCK.plan(B)           the block of a board B { l, b, h }: panels, size, weight, glue, clamps, cuts, blanks, what is left over
//   FBLOCK.bedarf(L)         [{ B, n }] so many boards → blocks, panels, glue, boards that come out
//   FBLOCK.tief(h) .dunkel(h) .durch(H)     smoking: how deep after h hours, how dark (0 … 1), hours until a board H thick is dark all through
//   FBLOCK.ablauf(B, { rauch, stunden })    what one watches (gg/gg_fertigung_block.js): { schritte, d, kapitel }        .stelle(P, t, out)
import { FHEBEN } from './fert_heben.js';
export const FBLOCK = (() => {
  const { min, max, round, floor, ceil, sqrt, exp } = Math;
  const PLATTE = { d: 18, l: 800, breiten: [200, 300, 400, 500, 600] };
  // the kerf of the band; what the first straight cut takes; what stays in the frame below; how much thicker a blank is than its board
  const SAEGE = { spalt: 2, oben: 10, fuss: 40, mehr: 3 };
  const RAND = 1; // so much goes off all round at least, or the side does not become clean
  const DICHTE = 0.7, // g/cm³, oak as it comes from the store
    LEIM = 150, // g/m² in every joint (data sheet of a common D3 glue, looked up 23.12.2026; the same sheet: open for ten minutes at most, 0.3–0.5 N/mm² on hard wood)
    ZWINGE = 6000, // N one clamp gives (assumed)
    PREIS = 69, // € for a square metre of panel, oak 18 mm (three stores, 23.12.2026: 68.6 to 71.8 €)
    TROCKEN = 240, // minutes in the clamps before it is sawn (Falko, 23.12.2026)
    RAUCH = 16; // hours in the box: over night to one day (Falko)
  const GROESSEN = [
    { id: 'klein', name: 'Klein', nenn: '30 × 20', l: 300, b: 198, h: 25 },
    { id: 'mittel', name: 'Mittel', nenn: '40 × 25', l: 398, b: 250, h: 30 },
    { id: 'gross', name: 'Groß', nenn: '50 × 30', l: 498, b: 300, h: 35 },
  ];
  // The panels lie along the board's length or across it: as he does it – little is cut off, and not more joints than it needs. A board as long as the panel
  // is wide loses the millimetre all round: from 40 cm become 39.8.
  function passend(l, b) {
    let best = null;
    for (const quer of [false, true]) {
      const a = quer ? b : l,
        s = quer ? l : b,
        w = PLATTE.breiten.find(v => v >= a);
      if (!w) continue;
      const n = ceil((s + 2 * RAND) / PLATTE.d - 1e-9),
        a1 = min(a, w - 2 * RAND),
        note = (w * n * PLATTE.d) / (a1 * s) + n * 0.002;
      if (!best || note < best.note - 1e-9) best = { quer, w, n, a: a1, s, note };
    }
    if (!best) return null;
    const { quer, w, n, a, s } = best,
      t = n * PLATTE.d;
    return { quer, w, n, t, l: quer ? s : a, b: quer ? a : s, rl: quer ? t : w, rb: quer ? w : t };
  }
  // the blank is trimmed by the router: so much on either side. What would be more the table saw takes off before
  const MEIST = 3;
  function rand(l, b) {
    const P = passend(l, b);
    if (!P) return { l: RAND, b: RAND };
    return { l: min(MEIST, max(RAND, (P.rl - l) / 2)), b: min(MEIST, max(RAND, (P.rb - b) / 2)) };
  }
  function plan(B) {
    const P = passend(B.l, B.b) || passend(PLATTE.breiten[4] - 2, 300),
      dicke = B.h + SAEGE.mehr,
      { spalt, oben, fuss } = SAEGE,
      n = max(0, floor((PLATTE.l - oben - fuss + spalt) / (dicke + spalt) + 1e-9)),
      flaeche = (P.w * PLATTE.l) / 1e6,
      m3 = (P.w * P.t * PLATTE.l) / 1e9;
    return {
      quer: P.quer,
      platten: P.n,
      w: P.w,
      t: P.t,
      l: PLATTE.l,
      fugen: P.n - 1,
      fuge: flaeche, // m² each
      m2: flaeche * P.n, // of panel that is bought
      leim: round((flaeche * (P.n - 1) * LEIM) / 10) * 10,
      kilo: m3 * DICHTE * 1000,
      zwingen: 10,
      druck: (10 * ZWINGE) / (flaeche * 1e6), // N/mm² in the joints
      preis: flaeche * P.n * PREIS,
      dicke,
      n,
      schnitte: n + 1,
      hub: dicke + spalt,
      rest: PLATTE.l - oben - n * (dicke + spalt) + spalt - spalt,
      nutzen: (n * B.l * B.b * B.h) / 1e9 / m3,
      fertig: [P.l, P.b, B.h],
      roh: [P.rl, P.rb, dicke],
    };
  }
  // so many boards of every size: whole blocks only
  function bedarf(L) {
    const Z = [];
    let leim = 0,
      kilo = 0,
      preis = 0;
    const platten = new Map();
    for (const { B, n } of L) {
      if (!(n > 0)) continue;
      const P = plan(B),
        bl = ceil(n / P.n);
      Z.push({ B, n, P, bloecke: bl, gibt: bl * P.n, uebrig: bl * P.n - n, platten: bl * P.platten });
      leim += bl * P.leim;
      kilo += bl * P.kilo;
      preis += bl * P.preis;
      platten.set(P.w, (platten.get(P.w) || 0) + bl * P.platten);
    }
    return { zeilen: Z, leim, kilo, preis, platten: [...platten].sort((a, b) => a[0] - b[0]) };
  }
  // ---- ammonia and the tannin of the oak: along the pores it goes ten times as deep as across them, ever slower (assumed: 4.2 mm in the first hour; the
  // shop's own words are „bis zu 1,5 cm“, which is one night) ----
  const TIEF = 4.2,
    tief = h => TIEF * sqrt(max(0, h)),
    dunkel = h => 1 - exp(-max(0, h) / 4.5),
    durch = H => (H / 2 / TIEF) ** 2;
  // ---------------------------------------------------------------- what one watches ----------------------------------------------------------------
  // d: seconds in the picture, min: minutes in the shop. The first times one sees every hand, then it goes ever faster.
  const KAPITEL = [
    ['leimen', 'Leimen'],
    ['saegen', 'Sägen'],
    ['fraesen', 'Fräsen'],
    ['rauch', 'Räuchern'],
    ['oel', 'Ölen'],
  ];
  const komma = (v, n = 1) => (round(v * 10 ** n) / 10 ** n).toString().replace('.', ',');
  function ablauf(B, o = {}) {
    const P = plan(B),
      S = [],
      stunden = o.stunden || RAUCH,
      dazu = (kap, id, d, mi, text, tun, x) => S.push(Object.assign({ kap, id, d, min: mi, text, tun }, x));
    // ---- the block ----
    dazu('leimen', 'platten', 5, 10, `${P.platten} Platten bereitlegen`, `Eiche, ${P.w / 10} × ${PLATTE.l / 10} cm, 1,8 cm dick. Staub abwischen, gleiche Kante nach vorn.`, { hand: true }); // prettier-ignore
    for (let i = 1; i < P.platten; i++)
      dazu('leimen', 'leim-' + i, i < 3 ? 4.2 : max(0.5, 1.5 - i * 0.1), 0.75, i < 3 ? 'Leim auftragen, Platte darauf' : `Platte ${i + 1} von ${P.platten}`, i < 3 ? 'Dünn und bis an den Rand, mit der Rolle. Dann die nächste Platte bündig auflegen.' : `Zügig: Der Leim bleibt nur rund zehn Minuten offen.`, { hand: i < 3, i }); // prettier-ignore
    dazu('leimen', 'zwingen', 7, 8, `${P.zwingen} Zwingen anziehen`, 'Kanthölzer quer darüber, von der Mitte nach außen. Leim muss überall herausquellen.', { hand: true }); // prettier-ignore
    dazu('leimen', 'trocknen', 5, TROCKEN, '4 Stunden trocknen', `${komma(P.leim / 1000, 2)} kg Leim in ${P.fugen} Fugen. Der Block bleibt so lange in den Zwingen.`, { warten: true }); // prettier-ignore
    // ---- blank after blank ----
    dazu('saegen', 'loesen', 2.5, 6, 'Zwingen ab', 'Leimperlen mit dem Stecheisen abstoßen, sie machen das Sägeband stumpf.', { hand: true }); // prettier-ignore
    dazu('saegen', 'heben', FHEBEN.ZEIT.steht, 5, 'Zu zweit in die Säge stellen', `Hochkant, ${round(P.kilo)} Kilo. Aus den Knien heben, einer führt, einer setzt ab.`, { hand: true }); // prettier-ignore
    dazu(
      'saegen',
      'keile',
      FHEBEN.ZEIT.bereit - FHEBEN.ZEIT.steht,
      3,
      'Unten festkeilen',
      'Einer hält, einer keilt. Der Rahmen ist niedriger als der letzte Schnitt.',
      {
        hand: true,
      }
    );
    dazu('saegen', 'gerade', 7, 3, 'Oben gerade schneiden', 'Eine dünne Scheibe weg, dann ist der Block oben eben und rechtwinklig.', { schnitt: 0 }); // prettier-ignore
    for (let i = 1; i <= P.n; i++)
      dazu('saegen', 'scheibe-' + i, i < 3 ? 7.4 : max(0.9, 2.6 - i * 0.2), 1.3, `Rohling ${i} von ${P.n}`, i < 3 ? `Die Säge ${komma(P.hub / 10)} cm tiefer: ${komma(P.dicke / 10)} cm Holz und der Schnitt. Dann durchschieben und abnehmen.` : `Jeder ${komma(P.dicke / 10)} cm dick, 3 mm mehr als das fertige Brett.`, { schnitt: i, hand: i < 3 }); // prettier-ignore
    dazu('saegen', 'stapel', 6, 4, `${P.n} Rohlinge aus einem Block`, `Unten bleiben ${komma(P.rest / 10)} cm im Rahmen. Als Nächstes in die Fräse.`, { schau: 'stapel' }); // prettier-ignore
    // ---- smoked, oiled ----
    if (o.rauch) {
      dazu('rauch', 'kiste', 5.5, 10, 'Fertig geschliffen in die Kiste', 'Auf die Kante, mit Abstand: Das Gas muss an beide Seiten.', { hand: true }); // prettier-ignore
      dazu('rauch', 'schale', 5, 4, 'Salmiakgeist in die Schale', 'Draußen, mit Atemschutz (Filter K), dichter Brille und Handschuhen.', { hand: true }); // prettier-ignore
      dazu('rauch', 'zu', 2, 1, 'Deckel und Klappe zu', 'Die Dichtung hält das Gas in der Kiste.', { hand: true });
      dazu('rauch', 'nacht', 9, stunden * 60, 'Über Nacht räuchern', 'Das Ammoniak färbt die Gerbsäure im Holz dunkel.', { warten: true, stunden }); // prettier-ignore
      dazu('rauch', 'auf', 4, 45, 'Öffnen und auslüften', 'Zurücktreten, erst lüften lassen, dann hineingreifen.', {
        hand: true,
      });
      dazu('rauch', 'heraus', 6, 4, 'Dunkel bis tief ins Holz', `Nach ${stunden} Stunden rund ${komma(min(B.h / 2, tief(stunden)) / 10)} cm von jeder Seite${tief(stunden) >= B.h / 2 ? ', also ganz durch' : ''}.`, { schau: 'brett' }); // prettier-ignore
    }
    dazu('oel', 'oelen', 8, 10, 'Mit Leinölfirnis einölen', 'Nach 20 Minuten abnehmen. Ölige Lappen ausbreiten, sie können sich entzünden.', { hand: true }); // prettier-ignore
    dazu('oel', 'fertig', 7, 0, 'Fertig', 'Noch zwei Tage, bis man es anfassen kann.', { schau: 'brett' });
    let t = 0,
      m = 0;
    for (const s of S) {
      s.t0 = t;
      s.m0 = m;
      t += s.d;
      m += s.min;
    }
    const kapitel = KAPITEL.filter(([id]) => id === 'fraesen' || S.some(s => s.kap === id)).map(([id, name]) => {
      const L = S.filter(s => s.kap === id);
      return L.length
        ? { id, name, t0: L[0].t0, t1: L[L.length - 1].t0 + L[L.length - 1].d }
        : { id, name, t0: -1, t1: -1 };
    });
    return { B, P, schritte: S, d: t, min: m, kapitel, rauch: !!o.rauch, stunden };
  }
  function stelle(A, t, out = {}) {
    const S = A.schritte;
    t = max(0, min(A.d, t));
    let a = 0,
      b = S.length - 1;
    while (a < b) {
      const k = (a + b + 1) >> 1;
      if (S[k].t0 <= t) a = k;
      else b = k - 1;
    }
    const s = S[a];
    out.i = a;
    out.s = s;
    out.u = s.d ? min(1, (t - s.t0) / s.d) : 1;
    out.min = s.m0 + s.min * out.u;
    return out;
  }
  return {
    PLATTE,
    SAEGE,
    RAND,
    DICHTE,
    LEIM,
    PREIS,
    TROCKEN,
    RAUCH,
    GROESSEN,
    KAPITEL,
    passend,
    rand,
    plan,
    bedarf,
    tief,
    dunkel,
    durch,
    ablauf,
    stelle,
    komma,
  };
})();
if (typeof window !== 'undefined') window.FBLOCK = FBLOCK;
