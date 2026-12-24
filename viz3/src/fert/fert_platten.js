// ===================== V33: the panels as one really buys them (FPLATTE, pure) =====================
// Falko, 24.12.2026, 16:22: „Wir bestellen … die Leimholzplatten … bei Bauhaus … 80 x 20 … für die mittleren … 40 x 80 … für die großen … leider keine 80 cm … sondern nur 50 mal …
// 2,20 Meter. … Die müssen wir halt dann nochmal teilen. Also die großen sogar durch 3 … in Suhl im Globus-Baumarkt … vor Ort kostenlos sägen lassen … Die solltest du sozusagen bei
// der Kostenkalkulation mit berücksichtigen, beziehungsweise auch im Prozess, wenn sinnvoll.“
// So a block is as high as the pieces are long: 80 cm out of a short panel, 73 out of a third of a long one – and then it gives two boards less.
// Oak, glued, 18 mm, quality B/C or „natur“; millimetres and euros with tax, looked up on the shops' pages 24.12.2026.
//   FPLATTE.LADEN              the shops: { id, name, platten: [{ l, b, eur }], frei, lang (€ for an order with long panels in it), zuschnitt, url }
//   FPLATTE.BREITEN            how wide a layer can be; 298 is half of a panel of 60 cm
//   FPLATTE.wahl(w, laden)     which panel makes a layer w wide the cheapest for what it gives:
//                              { P, l: how long the pieces are, teile: so many one behind the other, streifen: … side by side, stueck: both, eur: for one piece, schnitte: a panel }
//   FPLATTE.fracht(W)          € the carrier takes for an order of these panels: short ones come free (their own order of August 2026), long ones do not
//   FPLATTE.kauf(L, laden)     L: [[w, pieces]] → { zeilen: [{ w, P, W, stuecke, n: whole panels, uebrig: pieces left, eur }], platten, lieferung, eur, schnitte }
export const FPLATTE = (() => {
  const { floor, ceil, min } = Math;
  const D = 18, // mm thick, all of them
    HOCH = 800, // longer than this a block does not go between the rails of their saw
    KLEIN = 480, // … and a shorter one is not worth the pressing
    SPALT = 3, // the circular saw's kerf
    WEG = 70, // about so much of a block's height is lost at its top and at its foot
    BREITEN = [200, 298, 400, 500, 600];
  const STAND = '24.12.2026';
  const LADEN = [
    {
      id: 'bauhaus',
      name: 'Bauhaus',
      platten: [
        { l: 800, b: 200, eur: 10.95 },
        { l: 800, b: 400, eur: 21.95 },
        { l: 800, b: 600, eur: 33 },
        { l: 2200, b: 500, eur: 75.85 },
        { l: 2200, b: 600, eur: 89.95 },
      ],
      lang: 29.9,
      zuschnitt: false,
      wie: 'Kurze Platten kommen als Paket frei Haus, lange bringt die Spedition.',
      url: 'https://www.bauhaus.info/leimholzplatten/c/10000759',
    },
    {
      id: 'globus',
      name: 'Globus Suhl',
      platten: [
        { l: 800, b: 200, eur: 11.04 },
        { l: 800, b: 400, eur: 22.08 },
        { l: 800, b: 600, eur: 33 },
        { l: 2000, b: 200, eur: 27.6 },
        { l: 2000, b: 400, eur: 55.2 },
        { l: 2000, b: 600, eur: 82.8 },
      ],
      lang: 0,
      zuschnitt: true,
      wie: 'Selbst abholen und gleich dort zuschneiden lassen. Vorher anrufen, ob genug da ist.',
      url: 'https://www.globus-baumarkt.de/holz-bauelemente/bauholz/leimhoelzer/?filter=Holzart%3AEiche',
    },
  ];
  const laden = id => LADEN.find(s => s.id === id) || LADEN[0];
  const MERK = new Map();
  function wahl(w, id) {
    const S = laden(id),
      k = `${S.id} ${w}`;
    if (MERK.has(k)) return MERK.get(k);
    let best = null;
    for (const P of S.platten) {
      const streifen = floor((P.b + SPALT + 1) / (w + SPALT));
      if (!streifen) continue;
      for (let teile = 1; teile <= 4; teile++) {
        const l = min(HOCH, floor((P.l - (teile - 1) * SPALT) / teile));
        if (l < KLEIN) break;
        const eur = P.eur / (teile * streifen),
          note = eur / (l - WEG), // € for a millimetre of the block that becomes boards
          // the cuts for one panel: along it first, then across; none where nothing is left over
          laengs = P.b - w < 2 ? 0 : P.b - streifen * w - (streifen - 1) * SPALT < 3 ? streifen - 1 : streifen,
          quer = teile - 1 + (P.l - teile * l - (teile - 1) * SPALT > 2 ? 1 : 0);
        if (!best || note < best.note - 1e-9)
          best = {
            P,
            laden: S.id,
            l,
            teile,
            streifen,
            stueck: teile * streifen,
            eur,
            schnitte: quer + laengs,
            note,
          };
      }
    }
    MERK.set(k, best);
    return best;
  }
  const fracht = W => (W.P.l > HOCH ? laden(W.laden).lang : 0);
  function kauf(L, id) {
    const S = laden(id),
      zeilen = [];
    let eur = 0,
      platten = 0,
      schnitte = 0,
      lang = false;
    for (const [w, stuecke] of L) {
      const W = wahl(w, S.id);
      if (!W || !(stuecke > 0)) continue;
      const n = ceil(stuecke / W.stueck - 1e-9);
      zeilen.push({ w, P: W.P, W, stuecke, n, uebrig: n * W.stueck - stuecke, eur: n * W.P.eur });
      eur += n * W.P.eur;
      platten += n;
      schnitte += n * W.schnitte;
      if (W.P.l > HOCH) lang = true;
    }
    const lieferung = lang ? S.lang : 0;
    return { laden: S, zeilen, platten, holz: eur, lieferung, eur: eur + lieferung, schnitte };
  }
  return { D, HOCH, SPALT, BREITEN, STAND, LADEN, laden, wahl, fracht, kauf };
})();
if (typeof window !== 'undefined') window.FPLATTE = FPLATTE;
