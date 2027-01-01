// ===================== natur-flaechen 2: what stands where in a free bed or meadow (GBPFLANZUNG, pure) =====================
// How a good gardener plants, as rules: tall in the middle (or behind), low at the edge; every kind in groups of 3, 5, 7 that flow into one another;
// a few single plants give the bed its structure and come back in it; what covers the ground stands in front and creeps over the edging; light
// heads on thin stems are sprinkled through all of it; something is in bloom from May to October. Never a row, never a grid.
//   GBPFLANZUNG.beet(P, stil, { k, hinten })   → { pflanzen: [{ art, x, y, d, h, k, g }], steine: […], arten }   P: the bed's outline (own frame), k: a seed,
//                                              hinten: [x, y] a direction – the bed is seen from the other side only (a hedge, a wall behind it)
//   GBPFLANZUNG.wiese(P, art, { k })           → { pflanzen (nah: built leaf by leaf), halme, arten }                                  art: 'bunt' | 'margerite' | 'mohn' | 'hoch'
//   GBPFLANZUNG.rasen(P, { k })                → [{ art, x, y, h, k }] the small flowers of a lawn (gb_wiesenbild.js KLEIN)
//   GBPFLANZUNG.STILE, .WIESEN                 which kinds, in which place of the bed
// d: metres inside the outline; g: the number of the group (−1: sprinkled). Pure; the kinds are gb_gruen.js ARTEN.
import { GBFORM } from './gb_form.js';
import { GBGRUEN } from './gb_gruen.js';
export const GBPFLANZUNG = (() => {
  const { rnd } = GBFORM,
    { min, max, hypot, round, floor, sqrt, PI } = Math,
    clamp = (v, a, b) => max(a, min(b, v));
  // roles: struktur – single plants or threes, seen from everywhere; hoch, mitte, vorn – the drifts by their place between middle and
  // edge; saum – along the edge, over the edging; streu – single light ones through all
  // (v25-stimmig: more than a third of every planting stands in January – grasses, seed heads, evergreens, the canes of the roses –, else a bed is bare soil
  // for five months)
  const STILE = {
    stauden: {
      struktur: ['chinaschilf', 'reitgras'],
      hoch: ['rittersporn', 'phlox', 'sonnenhut_rot', 'rose'],
      mitte: [
        'salbei',
        'margerite',
        'pfingstrose',
        'schafgarbe',
        'taglilie',
        'sonnenhut_gelb',
        'aster',
        'fetthenne',
        'tuerkenmohn',
      ],
      vorn: ['katzenminze', 'storchschnabel', 'salbei', 'lampenputzer', 'lavendel'],
      saum: ['frauenmantel', 'storchschnabel', 'lavendel', 'purpurgloeckchen', 'katzenminze', 'thymian'],
      streu: ['zierlauch', 'eisenkraut'],
      streuJe: 0.9,
    },
    praerie: {
      struktur: ['reitgras', 'chinaschilf'],
      hoch: ['sonnenhut_rot', 'aster', 'reitgras'],
      mitte: ['sonnenhut_gelb', 'schafgarbe', 'sonnenhut_rot', 'lampenputzer', 'fetthenne', 'federgras'],
      vorn: ['federgras', 'salbei', 'fetthenne', 'lampenputzer', 'katzenminze'],
      saum: ['federgras', 'salbei', 'blauschwingel', 'thymian', 'katzenminze'],
      streu: ['eisenkraut', 'zierlauch', 'federgras'],
      streuJe: 1.6,
    },
    // under trees, on the north side: leaves of every form, little that blooms
    schatten: {
      struktur: ['farn'],
      hoch: ['astilbe', 'farn'],
      mitte: ['funkie', 'astilbe', 'farn', 'purpurgloeckchen', 'storchschnabel'],
      vorn: ['funkie', 'elfenblume', 'storchschnabel', 'purpurgloeckchen'],
      saum: ['elfenblume', 'frauenmantel', 'storchschnabel', 'purpurgloeckchen'],
      streu: [],
      streuJe: 0,
      stein: 0.12,
    },
    // for the kitchen and the bees: what is cut stands in front
    kraeuter: {
      struktur: ['rosmarin'],
      hoch: ['rosmarin', 'lavendel', 'salbei'],
      mitte: ['salbei', 'oregano', 'ringelblume', 't_minze', 'kamille', 'schafgarbe'],
      vorn: ['petersilie', 'oregano', 'schnittlauch', 'ringelblume'],
      saum: ['thymian', 'schnittlauch', 'petersilie', 'thymian'],
      streu: ['zierlauch'],
      streuJe: 0.2,
      stein: 0.1,
    },
    // boulders, gravel between them, cushions that creep over the stones: dry and sunny
    steingarten: {
      struktur: ['federgras'],
      hoch: ['lavendel', 'federgras', 'wolfsmilch'],
      mitte: ['blauschwingel', 'fetthenne', 'wolfsmilch', 'steinkraut', 'federgras'],
      vorn: ['steinkraut', 'thymian', 'blauschwingel'],
      saum: ['thymian', 'steinkraut', 'blauschwingel', 'thymian'],
      streu: ['zierlauch'],
      streuJe: 0.35,
      stein: 0.85,
      fels: 1.55, // real boulders, half a metre to a metre across
      luft: 0.5, // half of the drifts' places stay gravel
    },
    // roses in three heights with their old companions: lavender at their feet, blue spikes between them
    rosen: {
      struktur: ['rose'],
      hoch: ['rittersporn', 'rose'],
      mitte: ['margerite', 'salbei'],
      vorn: ['lavendel', 'salbei'],
      saum: ['lavendel', 'frauenmantel'],
      streu: ['zierlauch'],
      streuJe: 0.6,
      haupt: 'rose', // it comes back all over the bed
    },
    // white flowers over silver leaves still glow when it is nearly dark, and phlox smells in the evening: beside a bench
    weiss: {
      struktur: ['reitgras'],
      hoch: ['phlox_weiss', 'rose_weiss', 'rittersporn_weiss'],
      mitte: ['margerite', 'phlox_weiss', 'schafgarbe_weiss', 'rose_weiss', 'aster_weiss', 'salbei_weiss'],
      vorn: ['salbei_weiss', 'margerite', 'federgras', 'schafgarbe_weiss'],
      saum: ['blauschwingel', 'frauenmantel', 'salbei_weiss', 'federgras'],
      streu: ['zierlauch_weiss'],
      streuJe: 1.1,
    },
    // nectar from May into October: flat umbels, open heads, lips – what butterflies, bumblebees and hoverflies can land on
    falter: {
      struktur: ['reitgras'],
      hoch: ['sonnenhut_rot', 'phlox', 'aster'],
      mitte: ['sonnenhut_rot', 'fetthenne', 'schafgarbe', 'aster', 'oregano', 'salbei'],
      vorn: ['katzenminze', 'oregano', 'fetthenne', 'lavendel'],
      saum: ['lavendel', 'thymian', 'katzenminze', 'oregano'],
      streu: ['eisenkraut', 'zierlauch'],
      streuJe: 1.6,
    },
    // grasses move with every breath of wind and stand in the hoar frost all winter
    graeser: {
      struktur: ['chinaschilf', 'reitgras'],
      hoch: ['reitgras', 'chinaschilf'],
      mitte: ['lampenputzer', 'reitgras', 'fetthenne', 'federgras'],
      vorn: ['federgras', 'lampenputzer', 'blauschwingel'],
      saum: ['blauschwingel', 'federgras', 'blauschwingel'],
      streu: ['eisenkraut', 'zierlauch'],
      streuJe: 0.9,
    },
    // v25-stimmig: by the water and where the ground stays wet – iris and sedge like blades, purple spires of loosestrife, day lilies; lady's mantle holds the drops;
    // the asters come when the others are over
    feucht: {
      struktur: ['t_weiderich', 'chinaschilf'],
      hoch: ['t_weiderich', 'aster', 't_iris', 'astilbe'],
      mitte: ['taglilie', 'astilbe', 't_iris', 't_segge', 'funkie', 'astilbe'],
      vorn: ['t_segge', 'astilbe', 'frauenmantel', 't_sumpfdotter'],
      saum: ['t_segge', 'frauenmantel', 't_segge', 't_vergiss', 't_sumpfdotter'],
      streu: [],
      streuJe: 0,
    },
    // as at grandmother's: hollyhocks, dahlias, peonies, marigolds all together, asters and coneflowers into October – and enough of them for the vase
    bauern: {
      struktur: ['stockrose'],
      hoch: ['stockrose', 'aster', 'rittersporn', 'dahlie', 'phlox'],
      mitte: [
        'dahlie',
        'sonnenhut_gelb',
        'pfingstrose',
        'fetthenne',
        'margerite',
        'tuerkenmohn',
        'phlox',
        'ringelblume',
      ],
      vorn: ['ringelblume', 'lavendel', 'margerite', 'fetthenne', 'kamille'],
      saum: ['lavendel', 'ringelblume', 'storchschnabel', 'frauenmantel', 'schnittlauch'],
      streu: ['zierlauch'],
      streuJe: 0.4,
    },
    // v27-insel: the sunny edge of a forest garden – everything in it is eaten, comes back every year and covers the ground: lovage and rhubarb behind, comfrey
    // that is cut for mulch, herbs in front, strawberries that creep over the edge. No daffodils: all of them is poisonous, and the leaves look like chives
    essbar: {
      struktur: ['rhabarber', 'liebstoeckel'],
      hoch: ['beinwell', 'liebstoeckel', 'rhabarber'],
      mitte: ['kuechensalbei', 'oregano', 'schafgarbe', 'taglilie', 'minze', 'ringelblume'],
      vorn: ['oregano', 'erdbeere', 'kuechensalbei', 'schnittlauch', 'ringelblume'],
      saum: ['erdbeere', 'thymian', 'erdbeere', 'schnittlauch'],
      streu: ['zierlauch'],
      streuJe: 0.8,
    },
    // … and its floor in the shade: ferns, hostas (their shoots are eaten in Japan), wild garlic in spring and woodruff in May, wild strawberries where a little
    // light comes in, cranesbill for the bumblebees all summer. No Solomon's seal, no lily of the valley, no daffodil beside the wild garlic: their leaves look like it, and they are poisonous
    waldboden: {
      struktur: ['farn'],
      hoch: ['farn', 'funkie'],
      mitte: ['elfenblume', 'funkie', 'baerlauch', 'erdbeere', 'farn', 'storchschnabel', 'waldmeister'],
      vorn: ['elfenblume', 'erdbeere', 'waldmeister'],
      saum: ['erdbeere', 'elfenblume', 'erdbeere', 'waldmeister'],
      streu: [],
      streuJe: 0,
      stein: 0.08,
    },
    // what closes the ground under shrubs and on a bank: three low kinds in blocks of several square metres, a few grasses rise from them. In its third summer
    // one hardly weeds any more. (block: so many square metres of one kind together; wuchs: they have grown into one another.) For shade and half shade …
    teppich: {
      struktur: ['reitgras'],
      hoch: ['storchschnabel', 'frauenmantel'],
      mitte: ['storchschnabel', 'elfenblume', 'frauenmantel'],
      vorn: ['elfenblume', 'frauenmantel', 'storchschnabel'],
      saum: ['elfenblume', 'frauenmantel'],
      streu: [],
      streuJe: 0,
      block: 4,
      wuchs: 1.2,
    },
    // … and for the sun, on dry ground, too: barrenwort would burn there. (No flat cushions: on a bank one looks at them from the side, and they lie in it like boards)
    polster: {
      struktur: ['reitgras'],
      hoch: ['katzenminze', 'lavendel'],
      mitte: ['katzenminze', 'storchschnabel', 'lavendel'],
      vorn: ['storchschnabel', 'katzenminze', 'lavendel'],
      saum: ['storchschnabel', 'katzenminze'],
      streu: [],
      streuJe: 0,
      block: 4,
      wuchs: 1.2,
    },
    // dry and sunny, in chippings without a single boulder: grey leaves, cushions, light grasses, and between them the gravel shows. Plants, not gravel, take
    // most of the ground
    kiesbeet: {
      struktur: ['reitgras'],
      hoch: ['lavendel', 'kuechensalbei', 'federgras'],
      mitte: ['lavendel', 'katzenminze', 'salbei', 'fetthenne', 'federgras'],
      vorn: ['thymian', 'steinkraut', 'lavendel', 'blauschwingel'],
      saum: ['thymian', 'steinkraut'],
      streu: ['zierlauch', 'eisenkraut'],
      streuJe: 0.5,
      block: 1.5,
      luft: 0.2,
      weite: 1.24, // each keeps its own round shape
      wuchs: 1.1,
      haupt: 'lavendel',
    },
  };
  // plain versions of the kinds these need, only where the plants' own file (gb_gruen_arten.js) does not know them
  /* prettier-ignore */
  const EIGEN = {
    farn: { h: 0.68, b: 0.9, bau: 'rosette', gruen: '#4a7434', spitzen: '#78a24e', grund: { z: 'farn', n: 14, l: 0.72, b: 0.28, innen: 1.38, aussen: 0.7, mitte: 0.8, bogen: 1.05, r0: 0.04, seg: 4 }, zeit: { auf: [105, 150], bl: [], ab: [285, 320], wi: 'weg' }, weich: 0.8 },
    funkie: { h: 0.46, b: 0.72, bau: 'rosette', gruen: '#527a50', spitzen: '#83a266', grund: { z: 'herz', n: 26, l: 0.34, b: 0.62, innen: 1.22, aussen: 0.35, stiel: 0.5, haengt: 0.35, bogen: 0.6, r0: 0.05 }, kopf: 'aehre', gross: true, n: 3, fuss: 0.05, ueber: 1.35, neig: 0.15, kr: 0.018, kl: 0.18, fb: '#b9a8d2', sc: '#8a7a5a', dick: 0.0035, zeit: { auf: [110, 155], bl: [[190, 225]], ab: [280, 308], wi: 'weg' }, weich: 0.4 },
    astilbe: { h: 0.72, b: 0.5, bau: 'staude', n: 12, fuss: 0.09, neig: 0.18, dick: 0.003, gruen: '#3f6630', spitzen: '#5d8440', kopf: 'rispe', kl: 0.26, kr: 0.045, spitz: 0.85, stufen: 5, fein: true, farben: ['#d490ad', '#f0e6e6', '#b85a80'], sc: '#8a6246', blatt: { z: 'fieder', n: 3, l: 0.2, b: 0.14, bis: 0.55, el: 0.4 }, grund: { z: 'fieder', n: 14, l: 0.26, b: 0.6, el: 0.8, bogen: 0.7 }, zeit: { auf: [100, 160], bl: [[172, 214]], sa: [214, 366], ab: [285, 315], wi: 'steht' } },
    elfenblume: { h: 0.27, b: 0.5, bau: 'staude', n: 8, fuss: 0.12, neig: 0.5, dick: 0.0014, gruen: '#4f7a3c', spitzen: '#7da052', kopf: 'stern', kr: 0.012, fb: '#e8d06a', strauss: 4, grund: { z: 'herz', n: 34, l: 0.2, b: 0.42, el: 0.95, stiel: 0.6, haengt: 0.5, bogen: 0.4, flach: 0.3 }, zeit: { auf: [80, 125], bl: [[105, 140]], ab: [300, 335], wi: 'weg' }, weich: 0.6 },
    rosmarin: { h: 0.72, b: 0.62, bau: 'busch', gruen: '#4d6648', spitzen: '#74896a', zweige: { z: 'nadel', n: 116, l: 0.2, b: 0.34, tief: 0.3, bogen: 0.1, hoch: 0.72 }, kopf: 'stern', n: 26, stl: 0.02, tief: 0.3, kr: 0.009, fb: '#8f9fd0', zeit: { auf: [80, 130], bl: [[90, 140]], ab: [400, 401], wi: 'gruen' }, weich: 0.6 },
    oregano: { h: 0.4, b: 0.45, bau: 'staude', n: 21, fuss: 0.12, neig: 0.38, dick: 0.0022, gruen: '#56743c', spitzen: '#7b9650', kopf: 'dolde', kr: 0.021, neben: 2, fb: '#c288ac', kc: '#8a9a60', sc: '#8a6a58', blatt: { z: 'oval', n: 7, l: 0.028, b: 0.019, paar: true, bis: 0.88, el: 0.3 }, zeit: { auf: [92, 160], bl: [[182, 250]], sa: [250, 300], ab: [292, 322], wi: 'weg' } },
    petersilie: { h: 0.26, b: 0.32, bau: 'busch', gruen: '#3f7a2e', spitzen: '#69a446', zweige: { z: 'fieder', n: 84, l: 0.075, b: 0.72, tief: 0.2, bogen: 0.5, hoch: 0.7 }, n: 0, zeit: { auf: [95, 150], bl: [], ab: [315, 345], wi: 'weg' }, weich: 0.4 },
    schnittlauch: { h: 0.3, b: 0.26, bau: 'gras', halme: 64, fuss: 0.045, breit: 0.0032, lang: 0.95, steil: 1.3, bogen: 0.4, gruen: '#4f7d3c', spitzen: '#7aa25a', kopf: 'kugel', n: 7, ueber: 1.1, neig: 0.2, kr: 0.016, fb: '#b08ac8', sc: '#b8a888', zeit: { auf: [70, 115], bl: [[136, 178]], ab: [290, 320], wi: 'weg' }, dicht: 0.4 },
    ringelblume: { h: 0.42, b: 0.36, bau: 'staude', n: 10, fuss: 0.05, neig: 0.36, dick: 0.0034, gruen: '#5a7d3a', spitzen: '#7d9c50', kopf: 'korb', breit: true, kr: 0.029, farben: ['#ef9a1c', '#f0b32a', '#ea8416'], kc: '#a9641c', km: 0.3, kh: 0.15, sc: '#8a7a4a', schau: 0.45, knospen: true, blatt: { z: 'blatt', n: 5, l: 0.1, b: 0.025, bis: 0.8 }, zeit: { auf: [115, 158], bl: [[158, 285, 0.85]], sa: [240, 300], ab: [290, 315], wi: 'weg' } },
    kamille: { h: 0.42, b: 0.32, bau: 'staude', n: 15, fuss: 0.05, neig: 0.36, dick: 0.0016, gruen: '#5b7d40', spitzen: '#7f9c56', kopf: 'korb', kr: 0.0125, fb: '#f3f1e8', kc: '#e2b022', km: 0.42, kh: 0.42, sc: '#9a8a5a', strauss: 2, schau: 0.4, blatt: { z: 'fieder', n: 5, l: 0.05, b: 0.04, bis: 0.8 }, zeit: { auf: [95, 145], bl: [[149, 218]], ab: [225, 258], wi: 'weg' }, weich: 1.2 },
    t_minze: { h: 0.38, b: 0.45, bau: 'staude', n: 17, fuss: 0.13, neig: 0.3, dick: 0.0024, gruen: '#4a6a38', spitzen: '#6d8a4e', kopf: 'kugel', kr: 0.015, fb: '#a78ac2', sc: '#7c6a5a', stielc: '#6a4a48', blatt: { z: 'oval', n: 7, l: 0.05, b: 0.026, paar: true, bis: 0.92, el: 0.35 }, zeit: { auf: [98, 165], bl: [[190, 262]], sa: [262, 300], ab: [292, 320], wi: 'weg' }, weich: 0.6 },
    stockrose: { h: 1.85, b: 0.45, bau: 'staude', n: 4, fuss: 0.07, neig: 0.05, dick: 0.0085, glieder: 3, gruen: '#547438', spitzen: '#769250', kopf: 'aehre', gross: true, kr: 0.048, kl: 0.78, karten: 4, farben: ['#c9476f', '#e7a3b4', '#7a2440', '#f0dfb0', '#d96a5a'], sc: '#7c6a48', blatt: { z: 'rund', n: 9, l: 0.2, b: 0.2, von: 0.03, bis: 0.66, el: 0.4, klein: 0.5 }, zeit: { auf: [92, 172], bl: [[178, 250]], sa: [225, 280], ab: [288, 318], wi: 'weg' }, weich: 0.8 },
    dahlie: { h: 0.95, b: 0.6, bau: 'staude', n: 10, fuss: 0.08, neig: 0.3, dick: 0.0062, gruen: '#3c5f30', spitzen: '#577d40', kopf: 'schale', kr: 0.058, farben: ['#c0304a', '#e07f36', '#e5bd45', '#b2478c', '#8c1f35'], ringe: [[9, 1, 0.25], [8, 0.8, 0.7], [7, 0.58, 1.1]], pb: 0.46, pbogen: -0.2, sc: '#6b5a3a', schau: 0.75, knospen: true, blatt: { z: 'oval', n: 9, l: 0.13, b: 0.07, paar: true, bis: 0.86, el: 0.35 }, zeit: { auf: [130, 190], bl: [[190, 288]], ab: [292, 306], wi: 'weg' }, weich: 0.6 },
  };
  for (const [id, a] of Object.entries(EIGEN))
    if (!GBGRUEN.ARTEN[id]) GBGRUEN.ARTEN[id] = Object.assign(a, a.farben && !a.fb ? { fb: a.farben[0] } : {});
  // … and white ones of kinds that are there, for the bed that glows in the evening
  for (const [id, von, farben, mehr] of [
    ['phlox_weiss', 'phlox', ['#f4f1ea', '#ece8ea']],
    ['rose_weiss', 'rose', ['#f5f0e4', '#efe7da', '#f7f3ec']],
    ['aster_weiss', 'aster', ['#eeebf2', '#f4f1ee']],
    ['rittersporn_weiss', 'rittersporn', ['#eceef4', '#e3e7f2']],
    ['schafgarbe_weiss', 'schafgarbe', ['#f0ede1', '#f4f1e7']],
    ['salbei_weiss', 'salbei', ['#ebe8ee'], { spitze: '#dcdbe2', stielc: '#66774c' }],
    ['zierlauch_weiss', 'zierlauch', ['#eeecdf']],
  ])
    if (!GBGRUEN.ARTEN[id] && GBGRUEN.ARTEN[von])
      GBGRUEN.ARTEN[id] = Object.assign({}, GBGRUEN.ARTEN[von], { farben, fb: farben[0] }, mehr);
  const AUS = 0.4; // so far beyond its outline a meadow's last stems stand in the lawn (m)
  // a meadow: shares of its flowers, how many stems to the square metre, grasses that stand above the sward
  const WIESEN = {
    bunt: {
      arten: {
        w_margerite: 0.26,
        w_kornblume: 0.17,
        w_mohn: 0.14,
        w_schafgarbe: 0.12,
        w_hahnenfuss: 0.13,
        w_glockenblume: 0.08,
        w_rotklee: 0.1,
      },
      je: 25,
      gras: 2.6,
    },
    margerite: {
      arten: { w_margerite: 0.62, w_glockenblume: 0.12, w_hahnenfuss: 0.1, w_rotklee: 0.1, w_schafgarbe: 0.06 },
      je: 26,
      gras: 2.2,
    },
    mohn: { arten: { w_mohn: 0.52, w_kornblume: 0.3, w_margerite: 0.1, w_schafgarbe: 0.08 }, je: 25, gras: 2 },
    hoch: {
      arten: { w_schafgarbe: 0.3, w_moehre: 0.26, w_margerite: 0.16, w_rotklee: 0.12, w_glockenblume: 0.16 },
      je: 13,
      gras: 6,
    },
  };
  const A = id => GBGRUEN.ARTEN[id];
  // how far apart plants of a kind stand (m)
  const abstand = id => A(id).b * (A(id).bau === 'polster' ? 0.7 : A(id).b > 0.8 ? 0.78 : 0.66);
  const abst = (a, b) => sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));

  // the kinds for this bed: as many as its size bears; from May to October something in bloom, neighbours in the list differ in form
  function wahl(S, F, k) {
    const zahl = {
        struktur: F > 14 ? 2 : 1,
        hoch: F < 3 ? 1 : F < 9 ? 2 : 3,
        mitte: F < 3 ? 2 : F < 9 ? 4 : 6,
        vorn: F < 4 ? 2 : 3,
        saum: F < 3 ? 2 : F < 9 ? 3 : 4,
      },
      W = {},
      schon = new Set();
    let q = 0;
    for (const r of ['struktur', 'hoch', 'mitte', 'vorn', 'saum']) {
      const L = S[r].slice(),
        n = min(zahl[r], L.length);
      W[r] = [];
      while (W[r].length < n && L.length) {
        // the first of the list are the ones to begin with; which of the others come decides the seed; a kind already chosen for another
        // place of the bed may come back there – repetition holds a bed together –, but only once
        const i = floor(Math.pow(rnd(q++, k + 31), 1.6) * L.length),
          id = L.splice(i, 1)[0];
        if (schon.has(id) && W[r].length + L.length >= n && rnd(q++, k + 37) < 0.7) continue;
        schon.add(id);
        W[r].push(id);
      }
    }
    if (S.haupt) for (const r of ['hoch', 'mitte']) if (!W[r].includes(S.haupt)) W[r].unshift(S.haupt);
    // something in bloom in every month from May to September: what is missing comes for the last of the middle
    const bluht = m =>
      [...schon].some(id => (A(id).zeit.bl || []).some(([a, b, s = 1]) => s > 0.4 && a <= m + 8 && b >= m - 8));
    [150, 175, 215, 255].forEach((m, i) => {
      if (bluht(m)) return;
      const id = [...S.mitte, ...S.hoch, ...S.vorn].find(
        e => !schon.has(e) && A(e).zeit.bl.some(([a, b, s = 1]) => s > 0.4 && a <= m + 8 && b >= m - 8)
      );
      if (!id) return;
      schon.add(id);
      if (W.mitte.length > 3 + i) W.mitte[W.mitte.length - 1 - i] = id;
      else W.mitte.push(id);
    });
    return W;
  }

  // Falko's laptop builds a bed anew whenever its outline is drawn: 12 × 8 m within a tenth of a second. So what stands already is kept cell by cell,
  // distances are remembered – and nobody plants a thousand square metres full: from about 60 m² on the drifts are larger and further apart, mulch
  // shows between them, and about 600 plants are the most (o.leicht: a sketch while the outline is being drawn – the structure and a plant to a drift).
  // (S.block: what has to close the ground is planted full up to 95 m²)
  const VOLL = 60,
    HOECHST = 460; // plants in the drifts and gaps, those along the edge and the sprinkled ones not counted
  function beet(P, stil = 'stauden', o = {}) {
    const S = STILE[stil] || STILE.stauden,
      k = o.k || 0,
      leicht = !!o.leicht,
      F = GBFORM.inhalt(P),
      fein = leicht ? max(0.3, sqrt(F / 320)) : F <= 104 ? clamp(sqrt(F / 2600), 0.1, 0.2) : sqrt(F / 2600),
      voll = S.block ? 95 : VOLL,
      hoechstens = S.block ? 680 : HOECHST,
      gross = max(1, sqrt(F / voll)),
      hin = o.hinten || null,
      K = GBFORM.kasten(P),
      span = hin ? (K[1] - K[0]) * Math.abs(hin[0]) + (K[3] - K[2]) * Math.abs(hin[1]) : 0;
    // the places: scattered points with their distance from the edge
    const O = GBFORM.streu(P, fein, k + 3).map(q => ({
      x: q[0],
      y: q[1],
      r: q[2],
      d: GBFORM.abstand(P, q[0], q[1]),
      w: 1e9,
    }));
    if (!O.length) return { pflanzen: [], steine: [], arten: [] };
    let D = 0.35;
    for (const q of O) if (q.d > D) D = q.d;
    // 0 at the edge … 1 in the middle (or at the back)
    // … where it is seen from one side only: 0 in front, 1 at the back
    const seite = q => ((q.x - (K[0] + K[1]) / 2) * hin[0] + (q.y - (K[2] + K[3]) / 2) * hin[1]) / (span || 1) + 0.5,
      tiefe = q => (hin ? clamp(min(1, seite(q) * 1.15), 0, 1) : clamp(q.d / max(0.55, D * 0.92), 0, 1));
    for (const q of O) q.t = tiefe(q);
    // boulders first (a rock garden, here and there in the shade): in twos and threes, one big one with smaller ones leaning at it
    const steine = [],
      gf = S.fels || 1,
      nG = S.stein ? clamp(round((min(F, 90) * S.stein) / 2.2), 1, 18) : 0;
    for (let i = 0; i < nG; i++) {
      let b = null,
        bw = 0.7;
      for (const q of O) {
        if (q.d < 0.24) continue;
        let w = 1e9;
        for (const s of steine) w = min(w, abst(s, q));
        w = min(w, 3 * gross) * (0.6 + 0.8 * rnd(q.r * 997, k + 101 + i));
        if (w > bw) {
          bw = w;
          b = q;
        }
      }
      if (!b) break;
      const g = min(1, 0.55 + D * 0.4),
        m = 2 + floor(rnd(i, k + 103) * 2.6),
        a0 = rnd(i, k + 107) * 6.283;
      let r0 = 0;
      for (let j = 0; j < m; j++) {
        const a =
            (j ? (0.09 + 0.1 * rnd(i * 7 + j, k + 109)) * (0.6 + 0.4 * gf) : (0.2 + 0.13 * rnd(i, k + 111)) * gf) * g,
          w = a0 + j * 2.2 + rnd(i * 7 + j, k + 113),
          x = b.x + (j ? Math.cos(w) * (r0 + a) * 0.92 : 0),
          y = b.y + (j ? Math.sin(w) * (r0 + a) * 0.92 : 0),
          d = GBFORM.abstand(P, x, y);
        if (!j) r0 = a;
        if (d > a * 0.7) steine.push({ x, y, a, k: round(rnd(i * 7 + j, k + 115) * 1e5), d });
      }
    }
    const W = wahl(S, F, k),
      out = [],
      // what stands already, by cells of 90 cm (the largest two plants keep less than that between them)
      ZE = 0.9,
      zx = Math.ceil((K[1] - K[0]) / ZE) + 3,
      zy = Math.ceil((K[3] - K[2]) / ZE) + 3,
      B = new Array(zx * zy).fill(null),
      zelle = (x, y) => (floor((x - K[0]) / ZE) + 1) * zy + floor((y - K[2]) / ZE) + 1,
      // the plants near a place, each once: f(p, the square of its distance) → true: enough
      nahe = (x, y, f) => {
        const z = zelle(x, y);
        for (let i = z - zy; i <= z + zy; i += zy)
          for (let j = i - 1; j <= i + 1; j++) {
            const L = B[j];
            if (L)
              for (let q = 0; q < L.length; q++) {
                const p = L[q],
                  dx = p.x - x,
                  dy = p.y - y;
                if (f(p, dx * dx + dy * dy)) return true;
              }
          }
        return false;
      },
      // which ground is covered by a plant already, on a grid of its own (the gaps are looked up there)
      RQ = max(0.1, fein * 0.6),
      rx = Math.ceil((K[1] - K[0]) / RQ) + 1,
      ry = Math.ceil((K[3] - K[2]) / RQ) + 1,
      deckt = new Uint8Array(rx * ry),
      // a plant's room: plants of different kinds lean into one another a little
      frei = (x, y, id, f = 1) => {
        const a = abstand(id);
        // (cushions creep on to a stone, everything else stands beside it)
        for (const s of steine)
          if (abst(s, { x, y }) < s.a * 0.9 + (A(id).bau === 'polster' ? 0.02 : a * 0.3)) return false;
        return !nahe(x, y, (p, d2) => {
          if (p.g === -1) return false;
          const r = (a + p.ab) * 0.5 * f * (p.art === id ? 1 : 0.86);
          return d2 < r * r;
        });
      };
    let gr = 0,
      nr = 0;
    const setz = (id, x, y, g, h = 1) => {
      nr++;
      const p = {
          art: id,
          x,
          y,
          d: GBFORM.abstand(P, x, y),
          h: h * (S.wuchs || 1) * (0.9 + 0.2 * rnd(nr, k + 5)),
          k: round(rnd(nr, k + 7) * 1e6),
          g,
          ab: abstand(id),
        },
        z = zelle(x, y),
        r = A(id).b * 0.36 + 0.13,
        x1 = (x - K[0]) / RQ,
        y1 = (y - K[2]) / RQ,
        r1 = r / RQ;
      out.push(p);
      if (B[z]) B[z].push(p);
      else B[z] = [p];
      for (let i = max(0, Math.ceil(x1 - r1)); i <= min(rx - 1, x1 + r1); i++)
        for (let j = max(0, Math.ceil(y1 - r1)); j <= min(ry - 1, y1 + r1); j++)
          if ((i - x1) * (i - x1) + (j - y1) * (j - y1) < r1 * r1) deckt[i * ry + j] = 1;
    };
    // how tall a plant may be here: a narrow bed bears no reed two metres high
    const hoechst = 0.6 + D * 1.15;

    // ---- the structure: single tall ones well apart, back from the edge ----
    const st = W.struktur.filter(id => A(id).h * 0.85 <= hoechst),
      viele = S.haupt && S.struktur.includes(S.haupt) && F > 6, // (a rose bed: roses all over it, not only in its middle)
      nS = st.length ? clamp(round(F / (viele ? 2.6 : 6)), F > 2.2 ? 1 : 0, viele ? 14 : 7) : 0,
      SP = [];
    for (let i = 0; i < nS; i++) {
      let b = null,
        bw = 0.9;
      for (const q of O) {
        if (q.t < 0.5) continue;
        let w = 1e9;
        for (const p of SP) w = min(w, abst(p, q));
        w = min(w, 4 * gross) * (0.75 + 0.5 * q.r) * (0.7 + 0.3 * q.t);
        if (w > bw && (!SP.length || w > (viele ? 0.95 : 1.3))) {
          bw = w;
          b = q;
        }
      }
      if (!b) break;
      SP.push(b);
      setz(st[i % st.length], b.x, b.y, gr++);
    }
    // ---- along the edge: groups of one kind, a few plants each, now and then a gap where the next row comes forward ----
    const L = GBFORM.kurve([...P], true, 0.12),
      U = GBFORM.laenge(L, true),
      // (a long edge is not planted all along: groups with stretches of mulch between them)
      luecke = max(0, U / 52 - 1) + (leicht ? 3 : 0);
    let s = rnd(1, k + 11) * 0.3,
      i0 = -1,
      rest = 0,
      id = null,
      lauf = 0,
      li = 0,
      gl = 0;
    // (blocks of one kind run out to the edge by themselves)
    while (s < U && !S.block) {
      if (rest <= 0) {
        i0++;
        if (i0 && luecke) s += gl * luecke * (0.6 + 0.8 * rnd(i0, k + 14));
        id = W.saum[(i0 + floor(rnd(i0, k + 13) * 2)) % W.saum.length];
        rest = [3, 5, 3, 7, 5][floor(rnd(i0, k + 17) * 5)];
        if (U / (abstand(id) * rest) < 2) rest = 3;
        gl = rest * abstand(id);
        gr++;
      }
      const a = abstand(id) * (0.9 + 0.2 * rnd(s * 10, k + 19));
      while (li < L.length) {
        const p = L[li],
          z = L[(li + 1) % L.length],
          l = hypot(z[0] - p[0], z[1] - p[1]);
        if (lauf + l >= s) break;
        lauf += l;
        li++;
      }
      if (li >= L.length) break;
      const p = L[li],
        z = L[(li + 1) % L.length],
        l = hypot(z[0] - p[0], z[1] - p[1]) || 1,
        // inwards: less than half its spread – it leans and creeps a hand's breadth over the edge, here more, there less
        ein = A(id).b * (0.23 + 0.24 * rnd(s * 7, k + 23));
      let nx = -(z[1] - p[1]) / l,
        ny = (z[0] - p[0]) / l;
      if (!GBFORM.drin(P, p[0] + nx * 0.03, p[1] + ny * 0.03)) {
        nx = -nx;
        ny = -ny;
      }
      const x = p[0] + nx * ein,
        y = p[1] + ny * ein,
        // seen from one side only: at the back nothing low stands along the edge
        hint = hin && seite({ x, y }) > 0.72;
      if (!hint && GBFORM.drin(P, x, y) && frei(x, y, id, 0.9) && rnd(s * 13, k + 29) > 0.06) {
        setz(id, x, y, gr);
        rest--;
      }
      s += a;
    }
    gr++;
    // ---- the drifts: centres as far from one another as they can, each with the kind that suits its place ----
    const platz = S.block ? 1.45 * sqrt(S.block) : clamp(sqrt(F / clamp(F / 0.95, 3, 60)), 0.6, 1.3),
      Z = [];
    let neu = null; // the centre added last: every place remembers how far it is from the nearest
    for (let i = 0; i < (leicht ? 22 : 70); i++) {
      let b = null,
        bw = platz * 0.62;
      for (const q of O) {
        if (q.d < 0.2) continue;
        if (neu) {
          const e = abst(neu, q);
          if (e < q.w) q.w = e;
        }
        const w = Z.length ? q.w : 1 + q.r;
        if (w > bw) {
          bw = w;
          b = q;
        }
      }
      if (!b) break;
      neu = b;
      const t = b.t + (rnd(i, k + 41) - 0.5) * 0.16,
        r = t > 0.66 ? 'hoch' : t > 0.34 ? 'mitte' : 'vorn',
        nah = Z.filter(z => abst(z, b) < platz * 1.45 * gross).map(z => z.art),
        zahl = e => Z.filter(z => z.art === e).length,
        M = [
          ...W[r],
          ...(r === 'hoch' ? W.mitte.slice(0, S.haupt ? 1 : 2) : r === 'vorn' ? W.mitte.slice(-1) : []),
        ].filter(e => A(e).h * 0.8 <= hoechst);
      const L2 = M.length ? M : W.vorn;
      let art = L2[0],
        aw = 1e9;
      L2.forEach((e, j) => {
        const w =
          zahl(e) * (e === S.haupt ? 0.3 : 1.1) + (nah.includes(e) ? 5 : 0) + j * 0.12 + rnd(i * 17 + j, k + 43) * 0.9;
        if (w < aw) {
          aw = w;
          art = e;
        }
      });
      const a = rnd(i, k + 47) * PI;
      Z.push({
        x: b.x,
        y: b.y,
        art,
        co: Math.cos(a),
        si: Math.sin(a),
        c7: Math.cos(a * 7),
        s7: Math.sin(a * 7),
        g: gr++,
      });
    }
    // every place belongs to the drift nearest to it – measured longer one way than the other, its rim frayed
    const G = Z.map(() => []);
    if (Z.length)
      for (const q of O) {
        let b = 0,
          bd = 1e9;
        const fs = 0.1 * Math.sin(q.x * 6.1 + q.y * 4.3),
          fc = 0.1 * Math.cos(q.x * 6.1 + q.y * 4.3);
        for (let i = 0; i < Z.length; i++) {
          const z = Z[i],
            dx = q.x - z.x,
            dy = q.y - z.y,
            u = (dx * z.co + dy * z.si) * 0.72,
            v = (dy * z.co - dx * z.si) * 1.3,
            d = sqrt(u * u + v * v) + fs * z.c7 + fc * z.s7;
          if (d < bd) {
            bd = d;
            b = i;
          }
        }
        G[b].push([bd + q.r * 0.12, q]);
      }
    const n0 = out.length,
      // … of a large bed the groups are larger, but all together no more than the bed can carry
      je = min(leicht ? 1 : S.block ? 1e3 : 99, Z.length ? hoechstens / Z.length : 0);
    Z.forEach((z, i) => {
      if (S.luft && (!S.block || Z.length > 4) && z.g % 7 > 1 && rnd(i, k + 121) < S.luft) return; // gravel
      const L3 = G[i].sort((a, b) => a[0] - b[0]),
        ab = abstand(z.art) * 0.94 * (S.weite || 1),
        viel = min(max(1, je), S.block ? 1e3 : (A(z.art).b > 0.6 ? 3 : 7) * (gross > 1 ? min(1.6, gross) : 1)),
        setze = [];
      for (const [, q] of L3) {
        if (q.d < A(z.art).b * 0.3 || !frei(q.x, q.y, z.art, S.weite)) continue;
        if (setze.some(p => abst(p, q) < ab)) continue;
        setze.push(q);
        if (setze.length >= viel) break;
      }
      // odd numbers: the last of an even group stays out (two of a big kind may stand together)
      if (setze.length > 2 && setze.length % 2 === 0) setze.pop();
      for (const q of setze) setz(z.art, q.x, q.y, z.g);
    });
    // ---- gaps: low ones that cover the ground (in a large bed only close to the drifts) ----
    const fuell = S.luft || leicht ? [] : W.saum.concat(W.vorn).filter(e => A(e).h < 0.45),
      weit = F > voll ? 0.95 : 1e9;
    if (fuell.length)
      for (const q of O) {
        if (q.d < 0.16 || deckt[round((q.x - K[0]) / RQ) * ry + round((q.y - K[2]) / RQ)]) continue;
        if (F > voll && out.length - n0 > hoechstens) break;
        let w = 1e9,
          nb = 0.81,
          e = null,
          eg = -1;
        nahe(q.x, q.y, (p, d2) => {
          if (d2 < w) w = d2;
          if (d2 < nb && fuell.includes(p.art)) {
            nb = d2;
            e = p.art;
            eg = p.g;
          }
          return false;
        });
        if (w > weit * weit) continue;
        // (in a block the gap is filled by the same kind and belongs to it)
        setz(e || fuell[floor(q.r * fuell.length) % fuell.length], q.x, q.y, S.block && eg >= 0 ? eg : gr++, 0.86);
      }
    // ---- sprinkled through all of it: light heads on thin stems, in loose handfuls ----
    const nT = S.streu.length && !leicht ? min(60, round(F * S.streuJe)) : 0;
    let ti = 0;
    for (let i = 0; i < nT * 3 && ti < nT; i++) {
      const q = O[floor(rnd(i, k + 53) * O.length)],
        e = S.streu[floor(rnd(floor(ti / 4), k + 59) * S.streu.length) % S.streu.length];
      if (q.t < 0.16 || q.d < 0.22) continue;
      if (nahe(q.x, q.y, (p, d2) => d2 < (p.g === -1 ? 0.0484 : 0.0081))) continue;
      if (steine.some(s => abst(s, q) < s.a)) continue;
      setz(e, q.x, q.y, -1);
      ti++;
    }
    return { pflanzen: out, steine, arten: [...new Set(out.map(p => p.art))], D };
  }

  // vegetables in a bed with bends: the rows follow the edge, low ones outside, what climbs and towers in the middle; every few feet another kind,
  // so that no row is a wall of one thing. The kinds are those of the garden's vegetable beds (K.pflanze, bewuchs/bw_arten.js); gb_flaeche.js turns them
  // into the kinds of the harvest (gplan/gp_ernte_arten.js sorten). Herbs stand at the edge, where one reaches them.
  const REIHEN = [
    [
      ['erdbeere', 0.3],
      ['salat', 0.27],
      ['schnittlauch', 0.26],
      ['zwiebel', 0.13],
      ['petersilie', 0.28],
      ['tagetes', 0.24],
      ['thymian', 0.34],
    ],
    [
      ['moehre', 0.09],
      ['lauch', 0.15],
      ['mangold', 0.32],
      ['salat', 0.28],
    ],
    [
      ['kohl', 0.5],
      ['gruenkohl', 0.45],
      ['kartoffel', 0.36],
      ['mangold', 0.32],
    ],
    [
      ['tomate', 0.5],
      ['bohne', 0.34],
      ['sonnenblume', 0.45],
      ['rhabarber', 0.9],
    ],
  ];
  function gemuese(P, o = {}) {
    const k = o.k || 0,
      out = [],
      ab = GBFORM.feld(P),
      U = GBFORM.laenge(P, true);
    let nr = 0,
      D = 0.3;
    for (const q of GBFORM.streu(P, max(0.2, sqrt(GBFORM.inhalt(P) / 1500)), 1)) D = max(D, ab(q[0], q[1]));
    // (at most about 600: a field of vegetables is not planted for its looks)
    for (let r = 0, d = 0.2; d < D - 0.04 && out.length < (o.leicht ? 60 : 600); r++) {
      const weiter = [0.34, 0.42, 0.55, 0.6][min(3, r)],
        // (natur-zusammen: the last ring is the middle, in a bed of three rings, too – what climbs and towers stands there, the tomatoes first)
        innen = D > 0.7 && d + weiter >= D - 0.04,
        art0 = REIHEN[innen ? 3 : min(3, D < 0.8 ? r + 1 : r)],
        // the line at that distance from the edge: from the rim inwards, where it really lies so far inside
        L = [];
      for (const [x, y, nx, ny] of amRand(P, round(U / 0.04), k)) {
        const X = x - nx * d,
          Y = y - ny * d;
        if (Math.abs(ab(X, Y) - d) < 0.05) L.push([X, Y]);
      }
      // one after the other, every run of 1 to 2 m another kind
      let j = innen ? -1 : floor(rnd(r, k + 3) * art0.length),
        rest = 0,
        letzt = null;
      for (const q of L) {
        if (rest <= 0) {
          j++;
          rest = 0.9 + 1.2 * rnd(j + r * 9, k + 5);
        }
        const [art, weit] = art0[j % art0.length],
          l = letzt ? hypot(q[0] - letzt[0], q[1] - letzt[1]) : 9;
        if (l < weit * (o.leicht ? 4 : 1)) continue;
        if (out.some(p => hypot(p.x - q[0], p.y - q[1]) < min(weit, p.ab) * 0.9)) continue;
        nr++;
        // natur-stauden: no tin soldiers – heads of lettuce and cabbage differ by about a quarter, one in twelve is missing
        const kopf = art === 'salat' || art === 'kohl' || art === 'gruenkohl' || art === 'mangold';
        if (kopf && rnd(nr, k + 19) < 0.085) {
          rest -= min(l, 1);
          letzt = q;
          continue;
        }
        out.push({
          art,
          ab: weit,
          x: q[0] + (rnd(nr, k + 7) - 0.5) * 0.035,
          y: q[1] + (rnd(nr, k + 11) - 0.5) * 0.035,
          d,
          h: kopf ? 0.76 + 0.46 * rnd(nr, k + 13) : 0.9 + 0.2 * rnd(nr, k + 13),
          k: round(rnd(nr, k + 17) * 1e5),
          g: r,
        });
        rest -= min(l, 1);
        letzt = q;
      }
      d += weiter;
    }
    return { pflanzen: out, steine: [], arten: [...new Set(out.map(p => p.art))], D };
  }

  // n places along an outline, unevenly spaced: [x, y, the direction outwards]
  function amRand(P, n, k) {
    const S = [0],
      m = P.length;
    for (let i = 1; i <= m; i++) S.push(S[i - 1] + hypot(P[i % m][0] - P[i - 1][0], P[i % m][1] - P[i - 1][1]));
    let j = 0;
    return Array.from({ length: max(0, n) }, (_, i) => {
      const s = ((i + rnd(i, k)) / n) * S[m];
      while (j < m - 1 && S[j + 1] < s) j++;
      const a = P[j],
        b = P[(j + 1) % m],
        l = S[j + 1] - S[j] || 1,
        t = (s - S[j]) / l,
        x = a[0] + (b[0] - a[0]) * t,
        y = a[1] + (b[1] - a[1]) * t;
      let nx = (b[1] - a[1]) / l,
        ny = -(b[0] - a[0]) / l;
      if (GBFORM.drin(P, x + nx * 0.03, y + ny * 0.03)) {
        nx = -nx;
        ny = -ny;
      }
      return [x, y, nx, ny];
    });
  }
  // a meadow: its flowers in clouds – here more of one kind, there more of another –, thinner and thicker places, a lower rim
  // Along its rim – where one walks – the flowers are built leaf by leaf (NAH of them at most), further in they are light ones from the painted sheet
  // (gb_wiesenbild.js): there a hundred square metres have as many flowers as they need, and from above it is a light haze of colours, no mat.
  const NAH = 260,
    ALLE = 2100;
  function wiese(P, art = 'bunt', o = {}) {
    const M = WIESEN[art] || WIESEN.bunt,
      k = o.k || 0,
      F = GBFORM.inhalt(P),
      ids = Object.keys(M.arten),
      g = ids.map(e => M.arten[e]),
      wo = GBFORM.gruppen(P, g, k + 5),
      je = M.je + M.gras,
      U = GBFORM.laenge(P, true),
      tief = GBFORM.feld(P, 0.2),
      // a large meadow takes fewer to the square metre, those out in the lawn among them (leicht: while it is being drawn)
      dicht = min(o.leicht ? 0.4 : 1, (o.leicht ? 420 : min(o.alle || ALLE, ALLE)) / max(1, (F + U * AUS * 0.42) * je)),
      ab = sqrt(1 / (je * dicht)) * 0.92,
      out = [];
    GBFORM.streu(P, ab, k + 3).forEach((q, i) => {
      const [x, y] = q;
      // clouds: thick and thin
      const w =
        0.5 +
        0.28 * Math.sin(x * 0.9 + rnd(1, k) * 6.3) * Math.cos(y * 1.15 + rnd(2, k) * 6.3) +
        0.22 * Math.sin((x + y) * 2.1 + rnd(3, k) * 6.3);
      if (rnd(i, k + 11) > 0.45 + 0.75 * w) return;
      const X = x + (rnd(i, k + 13) - 0.5) * ab * 0.9,
        Y = y + (rnd(i, k + 17) - 0.5) * ab * 0.9;
      const f = tief(X, Y);
      if (f < 0.02) return;
      setz(X, Y, f, i);
    });
    // … and out into the lawn: single stems and flowers a foot beyond the outline, fewer the further out – nobody sees where the seed bag ended
    const nA = round(min(U * AUS * je * dicht * 0.42, o.leicht ? 60 : 420));
    amRand(P, nA, k + 61).forEach(([x, y, nx, ny], i) => {
      const a = AUS * Math.pow(rnd(i, k + 67), 1.7);
      setz(x + nx * a, y + ny * a, -a, i + 100000);
    });
    function setz(x, y, d, i) {
      let e;
      // (further out rather the grasses)
      if (rnd(i, k + 19) < M.gras / je + (d < 0 ? 0.12 - d * 0.5 : 0))
        e = rnd(i, k + 23) < 0.62 ? 'w_rispe' : 'w_knaul';
      else if (rnd(i, k + 29) < 0.62) e = ids[wo(x, y)];
      else {
        let a = rnd(i, k + 31),
          j = 0;
        while (j < g.length - 1 && (a -= g[j]) > 0) j++;
        e = ids[j];
      }
      out.push({
        art: e,
        x,
        y,
        d,
        h: 0.82 + 0.36 * rnd(i, k + 37) - 0.24 * (d < 0.5 ? 1 - max(0, d) / 0.5 : 0) + 0.3 * min(0, d),
        k: round(rnd(i, k + 41) * 1e6),
        g: 0,
      });
    }
    // which of them are built leaf by leaf: those at the rim, one after the other thinned out where there are too many
    // (umbels, bells, clover, panicles look better painted)
    const rand = out.filter(p => p.d < 1.1 && /mohn|margerite|kornblume|hahnenfuss/.test(p.art)),
      anteil = o.leicht ? 0 : NAH / max(NAH, rand.length);
    rand.forEach((p, i) => {
      if (rnd(i, k + 89) < anteil) p.nah = true;
    });
    // the sward they stand in: tufts of fine light grass, close together where the flowers are thick, none of them larger in a larger meadow
    const ab2 = max(0.36, sqrt(F / (o.leicht ? 260 : 950))),
      halme = GBFORM.streu(P, ab2, k + 47)
        .map((q, i) => ({ x: q[0], y: q[1], d: tief(q[0], q[1]), h: 0.72 + 0.5 * q[2], k: i * 7 + 1 }))
        .filter(e => e.d > 0.12 + 0.3 * rnd(e.k, k + 71));
    // its rim: smaller ones, thinner and thinner, some of them out in the lawn – no line, no arcs
    amRand(P, round(min(U * 5, o.leicht ? 60 : 420)), k + 71).forEach(([x, y, nx, ny], i) => {
      const a = 0.3 - 0.6 * Math.pow(rnd(i, k + 73), 0.8);
      if (rnd(i, k + 79) < 0.1 - a * 1.3) return;
      halme.push({
        x: x - nx * a,
        y: y - ny * a,
        d: a,
        h: 0.42 + 0.26 * rnd(i, k + 83) + 0.5 * max(0, a),
        k: i * 11 + 5,
      });
    });
    return { pflanzen: out, halme, arten: [...new Set(out.map(p => p.art))] };
  }
  // a lawn one walks barefoot on: daisies, white clover, speedwell in patches of their own, thick here and none there, a dandelion now and then
  const RASEN = { gaense: 0.42, weissklee: 0.24, ehrenpreis: 0.16, braunelle: 0.12, loewenzahn: 0.06 };
  function rasen(P, o = {}) {
    const k = o.k || 0,
      F = GBFORM.inhalt(P),
      ids = Object.keys(RASEN),
      wo = GBFORM.gruppen(P, Object.values(RASEN), k + 9),
      je = min(15, (o.leicht ? 120 : 1400) / max(1, F)),
      ab = sqrt(1 / je) * 0.92,
      out = [];
    GBFORM.streu(P, ab, k + 13).forEach(([x, y], i) => {
      const w =
        0.5 +
        0.34 * Math.sin(x * 0.8 + rnd(1, k) * 6.3) * Math.cos(y * 0.95 + rnd(2, k) * 6.3) +
        0.16 * Math.sin((x - y) * 1.9 + rnd(3, k) * 6.3);
      if (rnd(i, k + 15) > 1.25 * w * w + 0.06) return;
      const X = x + (rnd(i, k + 17) - 0.5) * ab * 0.95,
        Y = y + (rnd(i, k + 19) - 0.5) * ab * 0.95;
      if (GBFORM.abstand(P, X, Y) < 0.04) return;
      out.push({
        art: rnd(i, k + 21) < 0.74 ? ids[wo(X, Y)] : ids[floor(rnd(i, k + 23) * 4)],
        x: X,
        y: Y,
        h: 0.85 + 0.3 * rnd(i, k + 25),
        k: round(rnd(i, k + 27) * 1e6),
      });
    });
    return out;
  }
  return { beet, gemuese, wiese, rasen, amRand, STILE, WIESEN, AUS, abstand };
})();
if (typeof window !== 'undefined') window.GBPFLANZUNG = GBPFLANZUNG;
