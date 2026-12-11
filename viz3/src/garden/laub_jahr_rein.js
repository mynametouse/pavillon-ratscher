// ===================== garten-realismus (V21a): the leaves of the garden's trees through the year – the pure part (LAUBREIN) =====================
// Falko, 10.12.2026 („noch nicht echt genug“: Pflanzen und Bäume). The garden's own trees and hedge bushes (garden/trees.js) wore one
// look all year: the bushes with the tree kit's aspen twig a golden yellow, the apple trees hardly a leaf – autumn on the first of
// June. Their leaves follow the game's date now (garden/laub_jahr.js applies this to the garden's own leaf meshes):
//   bare           from mid-November to mid-April
//   leafing out    mid-April to mid-May: the first leaves of a fresh, yellowish green, more of them day by day
//   summer         full, green
//   autumn         from early October the green turns yellow and gold, then brown; from the end of October the leaves fall
// Each kind keeps its own days (hazel and alder early, oak and ash late; ash and alder drop their leaves almost green). Ratscher lies
// at 375 m in a valley with late frosts – the days are those of the Thuringian hills, not of the Rhine.
//   LAUBREIN.zustand(doy, art?)   → { phase: 'kahl' | 'austrieb' | 'sommer' | 'herbst', f: progress 0…1 within the phase,
//                                     sichtbar, anteil: the share of its leaves on the tree 0…1, farbe: [r, g, b] factors on the
//                                     summer colour, gelb: 0 green … 1 autumn-coloured }
//   LAUBREIN.ARTEN                 the kinds' own days { aus, herbst: days later (+) or earlier (−), gruen: drops its leaves green }
//   LAUBREIN.gruen(r, g, b)        a yellow autumn leaf's colour as the same leaf in summer (0…255 each) – the aspen twig's summer tint
//   LAUBREIN.doy(date)             the day of the year of a Date (UTC)
export const LAUBREIN = (() => {
  // days of the year: leaves appear, are full; colour begins, the fall begins, bare
  const AUS0 = 103,
    AUS1 = 136,
    HERBST0 = 276,
    FALL0 = 300,
    KAHL = 322;
  const ARTEN = {
    oakA: { aus: 8, herbst: 8 },
    oakB: { aus: 10, herbst: 10 },
    ash: { aus: 14, herbst: -8, gruen: true },
    aspen: { aus: 3, herbst: 0 },
    apple: { aus: 0, herbst: 2 },
    alder: { aus: -5, herbst: 12, gruen: true },
    bushA: { aus: -7, herbst: 0 },
    bushB: { aus: -3, herbst: -3 },
  };
  const lerp = (a, b, t) => a + (b - a) * t,
    mix = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)],
    clamp01 = v => Math.max(0, Math.min(1, v));
  const FRISCH = [1.06, 1.14, 0.74], // the yellowish green of new leaves
    VOLL = [1, 1, 1],
    GOLD = [1.95, 1.2, 0.36], // on a green leaf: yellow to gold
    BRAUN = [1.5, 0.82, 0.3],
    MATT = [0.92, 0.95, 0.8]; // a kind that stays green: duller before it falls
  function zustand(doy, art) {
    const A = (typeof art === 'string' ? ARTEN[art] : art) || {},
      d = ((Math.round(doy) - 1 + 366) % 366) + 1,
      a0 = AUS0 + (A.aus || 0),
      a1 = AUS1 + (A.aus || 0),
      h0 = HERBST0 + (A.herbst || 0),
      f0 = FALL0 + (A.herbst || 0),
      k = KAHL + (A.herbst || 0);
    if (d < a0 || d >= k) return { phase: 'kahl', f: 0, sichtbar: false, anteil: 0, farbe: VOLL.slice(), gelb: 0 };
    if (d < a1) {
      const f = (d - a0) / (a1 - a0);
      // a fifth of the leaves on the first day, all of them when the leafing out is done
      return { phase: 'austrieb', f, sichtbar: true, anteil: 0.2 + 0.8 * f, farbe: mix(FRISCH, VOLL, f * f), gelb: 0 };
    }
    if (d < h0)
      return { phase: 'sommer', f: (d - a1) / (h0 - a1), sichtbar: true, anteil: 1, farbe: VOLL.slice(), gelb: 0 };
    const f = (d - h0) / (k - h0),
      farb = clamp01((d - h0) / (f0 - h0)), // the colouring is done when the fall begins
      fall = clamp01((d - f0) / (k - f0));
    let farbe, gelb;
    if (A.gruen) {
      farbe = mix(VOLL, MATT, farb);
      gelb = 0;
    } else {
      farbe = fall > 0 ? mix(GOLD, BRAUN, fall) : mix(VOLL, GOLD, farb);
      gelb = farb;
    }
    // (the last tenth hangs on until the tree is bare)
    return { phase: 'herbst', f, sichtbar: true, anteil: 1 - 0.9 * fall, farbe, gelb };
  }
  // a pixel of the yellow twig as a green one: the hue of a yellow or orange leaf (20°–75°) turned to leaf green, a little darker and
  // less saturated; brown bark (dark or dull) stays as it is
  function gruen(r, g, b) {
    const R = r / 255,
      G = g / 255,
      B = b / 255,
      mx = Math.max(R, G, B),
      mn = Math.min(R, G, B),
      l = (mx + mn) / 2,
      dd = mx - mn;
    if (dd < 0.08) return [r, g, b];
    const s = dd / (1 - Math.abs(2 * l - 1) || 1);
    let h = mx === R ? ((G - B) / dd + 6) % 6 : mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4;
    h *= 60;
    if (h < 20 || h > 80 || s < 0.3 || l < 0.2) return [r, g, b];
    // orange leaves become the darker, yellow ones the lighter green
    const h2 = lerp(112, 92, clamp01((h - 28) / 40)),
      s2 = Math.min(0.62, s * 0.62),
      l2 = l * lerp(0.6, 0.72, clamp01((h - 28) / 40));
    const c = (1 - Math.abs(2 * l2 - 1)) * s2,
      x = c * (1 - Math.abs(((h2 / 60) % 2) - 1)),
      m = l2 - c / 2,
      q = h2 < 120 ? [x, c, 0] : [0, c, x];
    return [Math.round((q[0] + m) * 255), Math.round((q[1] + m) * 255), Math.round((q[2] + m) * 255)];
  }
  const doy = date => Math.floor((date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / 864e5) + 1;
  return { ARTEN, zustand, gruen, doy, TAGE: { AUS0, AUS1, HERBST0, FALL0, KAHL } };
})();
