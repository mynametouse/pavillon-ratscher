// ===================== V27c: the measures of the gantry router with its tool changer (FMASS, pure) =====================
// Falko, 23.12.2026, 20:33: „sichergehen, dass die dargestellte Fräse realistisch diese hier nachstellt in Aufbau, Funktionen und Arbeitsweise“ – an open gantry router for the bench:
// the table stands still, the gantry goes along y, the slide along x, the tall z box as a whole up and down. The tools hang in the last plate of the table, a changer takes them
// with compressed air. One sheet of numbers for the model (fert_mod_fraese.js, fert_mod_fraese_teile.js), the program (fert_bahn.js) and the texts.
// Metres in the machine's frame: x along the width, +y the front, z up; zero is the middle of the machine on the floor. It is a right-handed frame: for the one
// who stands before it and looks at it, +x is to the LEFT, −x to the right. The stop is front left, place 1 of the magazine left, the length sensor right.
export const FMASS = (() => {
  const HB = 0.735, // top of the stand
    Z0 = 0.84, // top of the table: z = 0 of the program
    RAHMEN = { b: 0.713, t: 0.926, h: 0.646 }, // outside; the height with z all the way up, over the stand
    // the table: coated boards 100 wide, an aluminium slot (M6) between them, along x; nuten: the middles of the slots in y, nut: how wide they are open
    TAFEL = {
      b: 0.643,
      t: 0.85,
      d: 0.019,
      raster: 0.1,
      nuten: [-0.325, -0.225, -0.125, -0.025, 0.075, 0.175, 0.275, 0.375], // (the first one between the last board and the magazine)
      nut: 0.0064,
    },
    DURCHLASS = 0.135, // from the table to the underside of the gantry's beam
    // where the spindle's axis can go (479 × 743 mm), and its nose: the underside of the changer, a holder's collar lies against it (194 mm)
    WEG = { x: [-0.2395, 0.2395], y: [-0.385, 0.358], z: [Z0 - 0.036, Z0 + 0.158] },
    MITTE = [0, (WEG.y[0] + WEG.y[1]) / 2],
    VOR = 0.165, // the spindle's axis stands so far in front of the middle of the gantry's beam
    // ---- the work ----
    ECKE = [0.225, 0.345], // the inner corner of the fixed stop, front left: the blank lies from there to the right (−x) and to the back (−y)
    BRETT = { l: 600, b: 400, d: [15, 70] }, // the largest blank in mm: its length lies along y, its width along x
    // ---- the magazine: the last plate of the table. A holder hangs in its block with the cone up, the cutter below the plate ----
    MAG = {
      y: -0.375,
      z: Z0 + 0.018, // top of a block: the collar lies on it
      x: Array.from({ length: 10 }, (_, i) => 0.235 - i * 0.047), // place 1 left … 10 right
      sensor: [-0.235, -0.375, Z0 + 0.03], // the button of the length sensor, right of them
      platte: [-0.425, -0.325, Z0 - 0.014, Z0], // the plate: y from, y to, z from, z to
    },
    NR = { plan: 1, kehl: 2, fase: 3, rund: 4, kontur: 5, taster: 10 }, // who hangs where; the other places are plugged
    // ---- a holder: cone up, collar, nut; the shank is never thicker than 8 mm ----
    // (the collar, d, is wider than the block's hole of 31 mm: the facing cutter, 30 mm, hangs down through it)
    HALTER = { kegel: 0.032, bolzen: 0.012, kragen: 0.006, d: 0.034, mutter: 0.02, dm: 0.019, schaft: 0.008 },
    LAENGE = { plan: 0.058, kehl: 0.06, fase: 0.058, rund: 0.058, kontur: 0.074, taster: 0.08 }, // from the nose to the tip (V28: the one that trims reaches down the side of the thickest board)
    // the nose when it takes a tool from the magazine or lets it go
    GREIF = MAG.z + HALTER.kragen,
    // ---- the shoe of the extraction: a clear oval plate with a ring of bristles, the hose beside the tool. It floats on the wood and is lifted by a small cylinder ----
    ABS = {
      x: [-0.088, 0.04], // the plate, from the axis
      y: [-0.041, 0.041],
      loch: 0.033, // half the hole: the changer goes through
      borsten: 0.035,
      tief: -0.075, // the tips of the bristles from the nose: hanging lowest …
      hoch: 0.05, // … and lifted for a change of tools
    },
    DUESE = [-0.056, 0], // the middle of the hose's stub, from the axis: right of the tool
    HUB = 0.014, // the side clamps move so far: the right one closes towards +x, the rear one towards +y
    // ---- speeds, mm per minute ----
    EIL = 5100, // x and y, 85 mm/s
    EILZ = 3000, // z, 50 mm/s
    LEISTUNG = 750, // W at the spindle
    DREHZAHL = [3500, 25000];
  // the middle of a blank of l × b mm in the corner of the stop
  const platz = (l, b) => [ECKE[0] - b / 2000, ECKE[1] - l / 2000];
  // does a blank fit? '' or what is too much
  const passt = (l, b) => (l > BRETT.l || b > BRETT.b ? (b <= BRETT.l && l <= BRETT.b ? 'drehen' : 'gross') : '');
  return {
    HB,
    Z0,
    RAHMEN,
    TAFEL,
    DURCHLASS,
    WEG,
    MITTE,
    VOR,
    ECKE,
    BRETT,
    MAG,
    NR,
    HALTER,
    LAENGE,
    GREIF,
    ABS,
    DUESE,
    HUB,
    EIL,
    EILZ,
    LEISTUNG,
    DREHZAHL,
    platz,
    passt,
  };
})();
