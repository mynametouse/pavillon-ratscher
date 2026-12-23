// ===================== natur-ernte 4: the kitchen garden as real small plants (GPKUECHE, data) =====================
// Falko: „nicht spielzeughaft“, „alles liebevoll modelliert … erkennbar“. The vegetables and herbs of the planner stood as two crossed cards with one drawing
// each; from a gardener's eyes over the bed they were flat. Here they are kinds of the plant builder of the free beds (gbau/gb_gruen.js: stems, bent
// leaves, heads – one material, one shader program for all): the tomato on its stake, the lettuce's ruffled rosette, thyme as a low cushion of sprigs.
// The fields are those of gbau/gb_gruen_arten.js; zeit: days of the year at about 400 m (planted out after the Ice Saints: tomatoes, beans, courgettes).
//   GPKUECHE.ART[plant id or bed kind] → the kind that stands for it      GPKUECHE.STAB  kinds that grow up a stake (its height, m)
// What is ripe on them – the fruit – comes from gplan/gp_ernte_form.js at the places gplan/gp_ernte.js says.
import { GBGRUEN } from '../gbau/gb_gruen.js';
/* prettier-ignore */
const ARTEN = {
  k_tomate: { h: 1.35, b: 0.55, bau: 'staude', n: 4, fuss: 0.035, neig: 0.06, dick: 0.0075, glieder: 4, gruen: '#4d7038', spitzen: '#6f9148', blatt: { z: 'fieder', n: 21, l: 0.29, b: 0.24, von: 0.12, bis: 0.98, el: 0.35, bogen: 1.25, klein: 0.4, seg: 3 }, zeit: { auf: [138, 200], bl: [], ab: [285, 305], wi: 'weg' }, dicht: 0.4 },
  k_stangenbohne: { h: 2.0, b: 0.42, bau: 'staude', n: 4, fuss: 0.05, neig: 0.04, dick: 0.004, glieder: 4, gruen: '#4a7434', spitzen: '#6a9446', blatt: { z: 'klee', n: 20, l: 0.15, b: 0.16, von: 0.08, bis: 1, el: 0.15, bogen: 0.9, klein: 0.3 }, zeit: { auf: [142, 195], bl: [], ab: [272, 296], wi: 'weg' }, dicht: 0.35 },
  k_buschbohne: { h: 0.42, b: 0.36, bau: 'staude', n: 8, fuss: 0.04, neig: 0.42, dick: 0.0035, gruen: '#46732f', spitzen: '#659345', blatt: { z: 'klee', n: 5, l: 0.13, b: 0.13, von: 0.4, bis: 1, el: 0.2, bogen: 0.7, klein: 0.2 }, zeit: { auf: [140, 185], bl: [], ab: [270, 292], wi: 'weg' } },
  k_erbse: { h: 0.95, b: 0.3, bau: 'staude', n: 11, fuss: 0.05, neig: 0.12, dick: 0.0022, gruen: '#6c9158', spitzen: '#8dad72', kopf: 'stern', kr: 0.014, fb: '#f0eef4', blatt: { z: 'oval', n: 11, l: 0.07, b: 0.044, paar: true, bis: 0.98, el: 0.2 }, zeit: { auf: [95, 150], bl: [[140, 185, 0.8]], ab: [205, 228], wi: 'weg' } },
  k_zucchini: { h: 0.48, b: 1.15, bau: 'rosette', gruen: '#4c7233', spitzen: '#6a9042', grund: { z: 'rund', n: 17, l: 0.68, b: 0.92, innen: 1.46, aussen: 0.98, stiel: 0.6, sd: 0.009, haengt: 0.12, bogen: 0.32, r0: 0.08, flach: 0.35, seg: 3 }, zeit: { auf: [140, 195], bl: [], ab: [280, 300], wi: 'weg' } },
  k_kuerbis: { h: 0.32, b: 1.7, bau: 'rosette', gruen: '#4a7031', spitzen: '#688d40', grund: { z: 'rund', n: 26, l: 0.46, b: 0.95, innen: 1.35, aussen: 0.98, stiel: 0.62, sd: 0.007, haengt: 0.05, bogen: 0.32, r0: 0.5, flach: 0.3, seg: 3 }, zeit: { auf: [142, 205], bl: [], ab: [275, 298], wi: 'weg' } },
  k_kartoffel: { h: 0.55, b: 0.5, bau: 'staude', n: 9, fuss: 0.07, neig: 0.4, dick: 0.0055, gruen: '#45693a', spitzen: '#5f8648', kopf: 'stern', kr: 0.018, farben: ['#e9e4f0', '#c9b2de'], schau: 0.5, blatt: { z: 'fieder', n: 7, l: 0.2, b: 0.15, von: 0.12, bis: 1, el: 0.35 }, zeit: { auf: [125, 170], bl: [[168, 195, 0.6]], ab: [212, 250], wi: 'weg' } },
  k_moehre: { h: 0.34, b: 0.32, bau: 'rosette', gruen: '#4b7a33', spitzen: '#6f9d47', grund: { z: 'fieder', n: 30, l: 0.36, b: 0.42, innen: 1.45, aussen: 1.12, bogen: 0.55, r0: 0.07, stiel: 0.4, sd: 0.0022, haengt: 1, seg: 3 }, zeit: { auf: [115, 180], bl: [], ab: [300, 330], wi: 'weg' } },
  k_zwiebel: { h: 0.42, b: 0.2, bau: 'gras', halme: 22, riemen: true, fuss: 0.05, breit: 0.0115, lang: 0.95, steil: 1.15, bogen: 0.5, gruen: '#5d8a62', spitzen: '#83a878', zeit: { auf: [98, 165], bl: [], ab: [205, 232], wi: 'weg' }, dicht: 0.5 },
  k_knoblauch: { h: 0.5, b: 0.18, bau: 'gras', halme: 12, riemen: true, fuss: 0.02, breit: 0.016, lang: 0.95, steil: 1.05, bogen: 0.8, gruen: '#6a8f62', spitzen: '#8fae7c', zeit: { auf: [75, 140], bl: [], ab: [172, 200], wi: 'weg' }, dicht: 0.5 },
  k_lauch: { h: 0.62, b: 0.36, bau: 'gras', halme: 13, riemen: true, fuss: 0.02, breit: 0.038, lang: 0.9, steil: 1.16, bogen: 0.65, gruen: '#4f7a5c', spitzen: '#7a9f80', zeit: { auf: [140, 235], bl: [], ab: [400, 401], wi: 'gruen' }, dicht: 0.5 },
  k_salat: { h: 0.17, b: 0.32, bau: 'rosette', gruen: '#7fae45', spitzen: '#b2cd6c', grund: { z: 'kraus', n: 30, l: 0.19, b: 0.92, innen: 1.5, aussen: 0.35, bogen: 0.2, r0: 0.03, mitte: 0.5, seg: 3, flach: 0.4 }, zeit: { auf: [105, 150], bl: [], ab: [290, 312], wi: 'weg' }, dicht: 0.6 },
  k_kohl: { h: 0.32, b: 0.62, bau: 'rosette', gruen: '#6f9276', spitzen: '#9ab59a', grund: { z: 'kraus', n: 20, l: 0.36, b: 0.86, innen: 1.05, aussen: 0.3, bogen: 0.1, dreh: 0.24, r0: 0.06, mitte: 0.75, seg: 3, flach: 0.4 }, zeit: { auf: [135, 205], bl: [], ab: [325, 345], wi: 'weg' }, dicht: 0.6 },
  k_gruenkohl: { h: 0.7, b: 0.62, bau: 'staude', n: 2, fuss: 0.01, neig: 0.03, dick: 0.014, stielc: '#8d9a72', gruen: '#43694a', spitzen: '#6b8c62', blatt: { z: 'kraus', n: 17, l: 0.36, b: 0.17, von: 0.3, bis: 1, el: 0.7, bogen: 1.3, klein: 0.35, seg: 4 }, zeit: { auf: [150, 230], bl: [], ab: [400, 401], wi: 'gruen' }, dicht: 0.4 },
  k_mangold: { h: 0.52, b: 0.5, bau: 'rosette', gruen: '#3f6f31', spitzen: '#5d8c40', grund: { z: 'kraus', n: 17, l: 0.5, b: 0.42, innen: 1.4, aussen: 1.05, stiel: 0.42, sd: 0.0085, sc: '#bf3546', haengt: 0.95, bogen: 0.6, r0: 0.05, seg: 3 }, zeit: { auf: [125, 180], bl: [], ab: [312, 335], wi: 'weg' } },
  k_rhabarber: { h: 0.65, b: 1.25, bau: 'rosette', gruen: '#48732f', spitzen: '#6b9441', grund: { z: 'herz', n: 15, l: 0.76, b: 0.72, innen: 1.46, aussen: 1.0, stiel: 0.55, sd: 0.0135, sc: '#b4404a', haengt: 0.25, bogen: 0.45, r0: 0.09, seg: 4, flach: 0.35 }, zeit: { auf: [82, 128], bl: [], ab: [275, 305], wi: 'weg' } },
  k_erdbeere: { h: 0.18, b: 0.42, bau: 'rosette', gruen: '#3f6d2e', spitzen: '#5f8c3e', grund: { z: 'klee', n: 26, l: 0.2, b: 1, innen: 1.45, aussen: 0.98, stiel: 0.68, sd: 0.0017, haengt: 0.3, bogen: 0.28, r0: 0.04, flach: 0.35 }, kopf: 'stern', n: 7, fuss: 0.05, ueber: 0.95, neig: 0.8, kr: 0.016, fb: '#f6f3ea', mitte: 0.95, dick: 0.0014, zeit: { auf: [75, 115], bl: [[118, 150]], ab: [400, 401], wi: 'gruen' } },
  k_walderdbeere: { h: 0.12, b: 0.34, bau: 'rosette', gruen: '#4a7a34', spitzen: '#6a9748', grund: { z: 'klee', n: 24, l: 0.14, b: 1, innen: 1.42, aussen: 0.95, stiel: 0.68, sd: 0.0012, haengt: 0.3, bogen: 0.28, r0: 0.05, flach: 0.35 }, kopf: 'stern', n: 8, fuss: 0.06, ueber: 1.1, neig: 0.7, kr: 0.01, fb: '#f6f3ea', mitte: 0.95, dick: 0.001, zeit: { auf: [75, 115], bl: [[112, 155]], ab: [400, 401], wi: 'gruen' } },
  k_petersilie: { h: 0.26, b: 0.3, bau: 'rosette', gruen: '#357328', spitzen: '#5a9a3c', grund: { z: 'fieder', n: 40, l: 0.24, b: 0.62, innen: 1.45, aussen: 0.95, stiel: 0.5, sd: 0.0017, haengt: 0.7, bogen: 0.5, r0: 0.04 }, zeit: { auf: [110, 165], bl: [], ab: [330, 350], wi: 'weg' } },
  k_dill: { h: 0.85, b: 0.34, bau: 'staude', n: 6, fuss: 0.05, neig: 0.16, dick: 0.0032, gruen: '#5f9048', spitzen: '#86ad62', kopf: 'dolde', kr: 0.055, fb: '#d8cc3e', kc: '#b9c257', sc: '#8a7a42', blatt: { z: 'fieder', n: 7, l: 0.17, b: 0.12, bis: 0.86 }, zeit: { auf: [115, 180], bl: [[185, 235]], sa: [230, 270], ab: [265, 290], wi: 'weg' }, weich: 1.4 },
  k_schnittlauch: { h: 0.29, b: 0.28, bau: 'gras', halme: 120, fuss: 0.055, breit: 0.0036, lang: 1, steil: 1.12, bogen: 0.45, gruen: '#4a8238', spitzen: '#6ea450', kopf: 'dolde', n: 11, ueber: 1.12, neig: 0.2, kr: 0.0165, fb: '#b583c8', sc: '#b7a070', dick: 0.0016, zeit: { auf: [72, 118], bl: [[142, 190]], sa: [188, 205], ab: [315, 338], wi: 'weg' }, dicht: 0.5 },
  k_thymian: { h: 0.2, b: 0.42, bau: 'busch', gruen: '#5b7647', spitzen: '#879a68', zweige: { z: 'zweig', n: 170, l: 0.1, b: 0.3, tief: 0.05, bogen: 0.35, hoch: 0.92 }, kopf: 'dolde', n: 40, stl: 0.02, tief: 0.2, kr: 0.0085, fb: '#b58cc0', kc: '#a9b07c', sc: '#8d7c62', dick: 0.0012, zeit: { auf: [80, 130], bl: [[160, 215]], sa: [215, 235], ab: [400, 401], wi: 'gruen' }, weich: 0.4 },
  k_salbei: { h: 0.42, b: 0.6, bau: 'busch', gruen: '#7b9069', spitzen: '#a3b18e', zweige: { z: 'oval', n: 130, l: 0.115, b: 0.32, tief: 0.05, bogen: 0.5, hoch: 0.95 }, kopf: 'aehre', n: 17, stl: 0.16, tief: 0.5, kr: 0.014, kl: 0.13, fb: '#7a66b4', spitze: '#9584c8', sc: '#8d8068', dick: 0.0022, zeit: { auf: [85, 135], bl: [[158, 208]], sa: [208, 225], ab: [400, 401], wi: 'gruen' }, weich: 0.5 },
  k_rosmarin: { h: 0.7, b: 0.55, bau: 'busch', gruen: '#4a6748', spitzen: '#7c9570', zweige: { z: 'nadel', n: 130, l: 0.24, b: 0.26, tief: 0.35, bogen: 0.12, hoch: 1 }, kopf: 'dolde', n: 26, stl: 0.01, tief: 0.4, kr: 0.009, fb: '#8f9ed2', kc: '#8f9ed2', sc: '#8d8478', zeit: { auf: [80, 130], bl: [[75, 135, 0.8]], ab: [400, 401], wi: 'gruen' }, weich: 0.4 },
  k_minze: { h: 0.55, b: 0.5, bau: 'staude', n: 26, fuss: 0.14, neig: 0.2, dick: 0.0026, gruen: '#3f7433', spitzen: '#639548', stielc: '#6a4a48', kopf: 'aehre', kr: 0.012, kl: 0.06, fb: '#b79ad2', sc: '#8d7a66', blatt: { z: 'oval', n: 8, l: 0.062, b: 0.03, paar: true, bis: 0.96, el: 0.35 }, zeit: { auf: [98, 160], bl: [[195, 250]], sa: [250, 270], ab: [290, 318], wi: 'weg' } },
  k_liebstoeckel: { h: 1.35, b: 0.75, bau: 'staude', n: 10, fuss: 0.12, neig: 0.18, dick: 0.0075, gruen: '#3f6f2d', spitzen: '#5f8f3f', kopf: 'dolde', kr: 0.045, fb: '#d6cd58', kc: '#b9c25c', sc: '#8a7a42', blatt: { z: 'fieder', n: 7, l: 0.32, b: 0.27, von: 0.15, bis: 0.9, el: 0.55, seg: 3 }, zeit: { auf: [80, 145], bl: [[188, 225]], sa: [222, 260], ab: [275, 305], wi: 'weg' }, weich: 1.2 },
  k_lavendel: { h: 0.46, b: 0.52, bau: 'busch', gruen: '#7c8a70', spitzen: '#9ca891', zweige: { z: 'nadel', n: 140, l: 0.17, b: 0.36, tief: 0.2, bogen: 0.12, hoch: 0.6 }, kopf: 'aehre', n: 74, stl: 0.2, tief: 0.35, kr: 0.0095, kl: 0.055, fb: '#6a56ae', spitze: '#8a74c4', sc: '#8e8478', dick: 0.0016, zeit: { auf: [80, 150], bl: [[174, 222]], sa: [222, 240], ab: [400, 401], wi: 'gruen' }, weich: 0.8 },
  k_ringelblume: { h: 0.42, b: 0.36, bau: 'staude', n: 12, fuss: 0.05, neig: 0.45, dick: 0.0042, gruen: '#6b9246', spitzen: '#8bae5c', kopf: 'korb', kr: 0.032, farben: ['#ea8a16', '#e8a21e', '#e67a12'], kc: '#8a4a16', km: 0.3, kh: 0.12, sc: '#8f8a4e', schau: 0.6, knospen: true, blatt: { z: 'blatt', n: 6, l: 0.11, b: 0.026, bis: 0.86 }, zeit: { auf: [118, 165], bl: [[162, 290]], sa: [230, 300, 0.2], ab: [292, 315], wi: 'weg' } },
  k_sonnenblume: { h: 1.9, b: 0.55, bau: 'staude', n: 1, fuss: 0.001, neig: 0.02, dick: 0.013, glieder: 4, gruen: '#557a35', spitzen: '#749a48', kopf: 'korb', kr: 0.16, breit: true, fb: '#ecb31a', kc: '#3a2412', km: 0.42, kh: 0.12, sc: '#4a3320', schau: 1.5, knospen: true, blatt: { z: 'herz', n: 15, l: 0.28, b: 0.2, von: 0.1, bis: 0.92, el: 0.25, bogen: 0.9, klein: 0.35, seg: 3 }, zeit: { auf: [125, 205], bl: [[202, 258]], sa: [256, 300], ab: [285, 312], wi: 'weg' }, dicht: 0.3 },
  k_kapuzinerkresse: { h: 0.3, b: 0.8, bau: 'staude', n: 34, fuss: 0.14, neig: 1.15, dick: 0.0022, gruen: '#5b9048', spitzen: '#85b364', kopf: 'schale', kr: 0.034, farben: ['#ec7a14', '#e2551a', '#f0a81e'], ringe: [[5, 1, 0.55]], pb: 1, kc: '#a83a10', km: 0.16, kh: 0.1, sc: '#8a9a50', schau: 0.9, grund: { z: 'rund', n: 52, l: 0.12, b: 0.98, el: 0.75, stiel: 0.9, sd: 0.0014, haengt: 0.1, bogen: 0.1, flach: 0.25 }, zeit: { auf: [135, 185], bl: [[170, 285, 0.55]], ab: [284, 300], wi: 'weg' } },
  k_baerlauch: { h: 0.26, b: 0.3, bau: 'rosette', gruen: '#4a8038', spitzen: '#6fa450', grund: { z: 'herz', n: 16, l: 0.25, b: 0.26, innen: 1.3, aussen: 0.55, bogen: 0.8, r0: 0.05, stiel: 0.25, sd: 0.002, haengt: 0.8, seg: 3 }, kopf: 'dolde', n: 5, fuss: 0.04, ueber: 1.05, neig: 0.15, kr: 0.026, fb: '#f4f4ec', sc: '#b8b07a', dick: 0.002, zeit: { auf: [70, 105], bl: [[118, 150]], ab: [150, 178], wi: 'weg' } },
  k_beinwell: { h: 0.85, b: 0.85, bau: 'staude', n: 9, fuss: 0.1, neig: 0.34, dick: 0.007, gruen: '#4c7136', spitzen: '#6c9048', kopf: 'aehre', kr: 0.024, kl: 0.07, gross: true, fb: '#7d5aa0', sc: '#7d6c50', blatt: { z: 'herz', n: 6, l: 0.24, b: 0.085, el: 0.45 }, grund: { z: 'herz', n: 18, l: 0.44, b: 0.34, el: 0.9, bogen: 1, seg: 3 }, zeit: { auf: [82, 135], bl: [[132, 185], [215, 240, 0.4]], sa: [190, 210], ab: [285, 312], wi: 'weg' } },
  k_narzisse: { h: 0.38, b: 0.16, bau: 'gras', halme: 13, riemen: true, fuss: 0.02, breit: 0.013, lang: 0.9, steil: 1.25, bogen: 0.35, gruen: '#5c8a5c', spitzen: '#7fa878', kopf: 'schale', n: 2, ueber: 1.05, neig: 0.12, dick: 0.0035, kr: 0.042, farben: ['#f2d232', '#f4dc50'], ringe: [[6, 1, 0.1], [6, 0.55, 1.25]], pb: 0.62, pbogen: 0.2, kc: '#e0901a', km: 0.24, kh: 0.42, sc: '#a89a62', schau: 1.6, zeit: { auf: [62, 98], bl: [[84, 118]], ab: [140, 170], wi: 'weg' } },
  k_akelei: { h: 0.62, b: 0.36, bau: 'staude', n: 9, fuss: 0.05, neig: 0.28, dick: 0.0024, gruen: '#5f8060', spitzen: '#7f9c74', kopf: 'schale', kr: 0.026, farben: ['#5f4aa2', '#8a5aa8', '#c48ab8'], ringe: [[5, 1.15, 0.2], [5, 0.7, 1.05]], pb: 0.75, kc: '#e6d070', km: 0.16, kh: 0.5, sc: '#9a8c60', schau: 1.2, knospen: true, strauss: 3, blatt: { z: 'klee', n: 3, l: 0.07, b: 0.075, bis: 0.6 }, grund: { z: 'klee', n: 22, l: 0.17, b: 0.95, el: 0.95, stiel: 0.62, haengt: 0.35 }, zeit: { auf: [80, 130], bl: [[132, 170]], sa: [172, 205], ab: [275, 300], wi: 'weg' }, weich: 1.4 },
  k_schafgarbe: { h: 0.52, b: 0.45, bau: 'staude', n: 15, fuss: 0.11, neig: 0.22, dick: 0.0028, gruen: '#5d7a48', spitzen: '#7d975c', kopf: 'dolde', kr: 0.045, farben: ['#f1ece0', '#f4f1e8', '#ecdcd8'], kc: '#a9ad86', sc: '#7c6243', blatt: { z: 'fieder', n: 5, l: 0.12, b: 0.04, bis: 0.8 }, grund: { z: 'fieder', n: 18, l: 0.18, b: 0.24, el: 0.85 }, zeit: { auf: [85, 155], bl: [[160, 280]], sa: [270, 366], ab: [295, 322], wi: 'steht' } },
};
Object.assign(GBGRUEN.ARTEN, ARTEN);
export const GPKUECHE = (() => {
  // the planner's plants (pflanzen.json) and the kinds of the planned beds (BWARTEN.beet) → the kind that is built
  /* prettier-ignore */
  const ART = {
    tomate: 'k_tomate', buschbohne: 'k_buschbohne', erbse: 'k_erbse', zucchini: 'k_zucchini', kuerbis: 'k_kuerbis', kartoffel: 'k_kartoffel', moehre: 'k_moehre', zwiebel: 'k_zwiebel',
    knoblauch: 'k_knoblauch', lauch: 'k_lauch', pfluecksalat: 'k_salat', gruenkohl: 'k_gruenkohl', mangold: 'k_mangold', rhabarber: 'k_rhabarber', gartenerdbeere: 'k_erdbeere',
    walderdbeere: 'k_walderdbeere', petersilie: 'k_petersilie', dill: 'k_dill', schnittlauch: 'k_schnittlauch', thymian: 'k_thymian', salbei: 'k_salbei', rosmarin: 'k_rosmarin', minze: 'k_minze',
    liebstoeckel: 'k_liebstoeckel', lavendel: 'k_lavendel', ringelblume: 'k_ringelblume', sonnenblume: 'k_sonnenblume', kapuzinerkresse: 'k_kapuzinerkresse', baerlauch: 'k_baerlauch',
    'beinwell-bocking-14': 'k_beinwell', narzisse: 'k_narzisse', akelei: 'k_akelei', schafgarbe: 'k_schafgarbe', phlox: 'phlox', sonnenhut: 'sonnenhut_rot',
    // … as the beds of gbau/gb_bau.js call them
    salat: 'k_salat', kohl: 'k_kohl', bohne: 'k_stangenbohne', erdbeere: 'k_erdbeere',
  };
  // a stake (its height, m); how many stand close together for one plant of the plan (a hand's breadth apart: the kilos of GPMODEL.kgFull are theirs)
  const STAB = { k_tomate: 1.5, k_stangenbohne: 2.15 },
    MEHR = { moehre: 4, zwiebel: 3, lauch: 3, knoblauch: 1 };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    h01 = (k, n) => {
      let h = (Math.imul(k | 0, 374761393) + Math.imul(n | 0, 668265263)) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    },
    zahl = t => {
      let h = 2166136261;
      for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
      return h >>> 0;
    };
  // the finer models of the perennials (gbau/gb_staude.js, a sister's work) win where they draw the very same plant
  const feiner = a =>
    !!(typeof window !== 'undefined' && window.GBSTAUDE && window.GBSTAUDE.kennt && window.GBSTAUDE.kennt(a));
  // … and bring their own stake
  const stab = a => (own(STAB, a) && !feiner(a) ? STAB[a] : 0);
  const fuer = (id, karte) => own(ART, id) && !(karte && (karte === id || karte === ART[id]) && feiner(karte));
  // is anything of the kind above the ground on that day?
  function da(art, doy) {
    const z = (GBGRUEN.ARTEN[art] || {}).zeit;
    return !z || !z.auf || (doy >= z.auf[0] - 4 && (doy <= z.ab[1] || z.wi === 'gruen' || z.wi === 'trocken'));
  }
  // the plants of the plan: [{ e: entry of GPLAN.entries(), s: size { h, w }, z0 }] → { liste (gb_gruen.js, site metres), staebe [[x, y, z, h]] }
  // E: who knows what has been harvested (gg/gg_ernte.js: rest(e) – 0 nothing left … 1 all of it) or null
  function liste(L, doy, E) {
    const out = [],
      staebe = [];
    for (const { e, s, z0 } of L) {
      const art = ART[e.p.id],
        A = GBGRUEN.ARTEN[art];
      if (!A) continue;
      const rest = E && E.rest ? E.rest(e) : 1;
      if (rest <= 0) continue;
      const k0 = zahl(e.seed),
        jahr = e.p.form === 'einjaehrig' || e.p.schicht === 'wurzel',
        h =
          (jahr ? 0.9 + 0.18 * h01(k0, 1) : clamp(s.h / A.h, 0.4, 1.3)) *
          rest *
          (e.kraft < 1 ? 0.6 + 0.4 * e.kraft : 1),
        teppich = !jahr && s.w > A.b * 1.7,
        n = MEHR[e.p.id] || (teppich ? clamp(Math.round((s.w / A.b) ** 2 * 0.55), 2, 7) : 1),
        weit = teppich ? s.w * 0.36 : 0.075;
      for (let j = 0; j < n; j++) {
        const w = (j / n) * 6.2832 + h01(k0, 7) * 6.28,
          r = n > 1 ? weit * (teppich ? Math.sqrt((j + 0.4) / n) : 1) : 0;
        out.push({
          art,
          x: e.x + Math.cos(w) * r,
          y: e.y + Math.sin(w) * r,
          z: z0 - 0.005,
          h: h * (n > 1 ? 0.88 + 0.24 * h01(k0, 20 + j) : 1),
          k: (k0 + j * 7919) >>> 0,
        });
      }
      if (stab(art) && da(art, doy)) staebe.push([e.x + 0.035, e.y + 0.02, z0, stab(art)]);
    }
    return { liste: out, staebe };
  }
  // the kitchen garden of a free bed (gbau/gb_flaeche.js, Bepflanzung „Küchengarten“): in rows, the tall ones behind, herbs and strawberries along the
  // front. P: the outline, abstand(P, x, y): how far inside → { pflanzen: [{ art, x, y, d, h, k }], D }
  /* prettier-ignore */
  const REIHEN = [
    [['k_stangenbohne', 0.42, 0.22], ['k_tomate', 0.56, 0.62], ['k_sonnenblume', 0.45, 0.16]],
    [['k_zucchini', 0.95, 0.2], ['k_mangold', 0.4, 0.26], ['k_kohl', 0.54, 0.34], ['k_gruenkohl', 0.5, 0.2]],
    [['k_kartoffel', 0.36, 0.42], ['k_moehre', 0.13, 0.58]],
    [['k_salat', 0.31, 0.44], ['k_zwiebel', 0.13, 0.3], ['k_lauch', 0.15, 0.26]],
    [['k_erdbeere', 0.36, 0.34], ['k_petersilie', 0.28, 0.16], ['k_schnittlauch', 0.27, 0.14], ['k_ringelblume', 0.3, 0.12], ['k_thymian', 0.36, 0.24]],
  ];
  function garten(P, { k = 1, abstand }) {
    const x0 = Math.min(...P.map(q => q[0])) + 0.22,
      x1 = Math.max(...P.map(q => q[0])) - 0.22,
      hoehe = Math.max(...P.map(q => q[1])) - Math.min(...P.map(q => q[1])),
      y0 = Math.min(...P.map(q => q[1])) + Math.min(0.34, hoehe * 0.16),
      y1 = Math.max(...P.map(q => q[1])) - Math.min(0.42, hoehe * 0.2),
      n = Math.max(1, Math.round((y1 - y0) / 0.47) + 1),
      out = [];
    let D = 0,
      i = 0;
    for (let r = 0; r < n; r++) {
      const y = n > 1 ? y1 - ((y1 - y0) * r) / (n - 1) : (y0 + y1) / 2,
        R = r === n - 1 && n > 1 ? REIHEN[4] : r === 0 ? REIHEN[0] : REIHEN[1 + ((r - 1) % 3)];
      // the row runs as far as the outline lets it
      let a = x0,
        e = x1;
      while (a < e && abstand(P, a, y) < 0.18) a += 0.06;
      while (e > a && abstand(P, e, y) < 0.18) e -= 0.06;
      const l = e - a;
      if (l < 0.3) continue;
      for (const [art, ab, teil] of R) {
        const b = a + l * teil;
        for (let x = a + ab / 2; x < b - ab * 0.2; x += ab) {
          i++;
          const px = x + (h01(k * 91 + i, 1) - 0.5) * ab * 0.16,
            py = y + (h01(k * 91 + i, 2) - 0.5) * 0.05,
            d = abstand(P, px, py);
          if (d < 0.17) continue;
          D = Math.max(D, d);
          out.push({ art, x: px, y: py, d, h: 0.92 + 0.16 * h01(k * 91 + i, 3), k: (k * 7907 + i * 131) >>> 0 });
        }
        a = b;
      }
    }
    return { pflanzen: out, D };
  }
  // a planting of gbau/gb_pflanzung.js (rows that follow the bow of a bed) in the kinds of the harvest: what can be picked is picked there, too
  const sorten = Q =>
    Object.assign({}, Q, {
      pflanzen: Q.pflanzen.map(p => (own(ART, p.art) ? Object.assign({}, p, { art: ART[p.art] }) : p)),
    });
  // the stakes of a list of plants in a thing's own frame: parts for gbau/gb_3d.js
  function stangen(L, ph = 0) {
    return L.filter(q => stab(q.art)).map(({ art, x, y, z, h = 1 }) => ({
      t: 'stab',
      m: 'holz',
      ph,
      von: [x + 0.035, y + 0.02, z - 0.12],
      bis: [x + 0.035, y + 0.02, z + STAB[art] * Math.min(1, h)],
      q: [0.024, 0.024],
      cast: false,
    }));
  }
  // a planned bed (gbau/gb_bau.js: parts { t: 'pflanze', art, c: [x, y, z], h, k }): its kitchen kinds become one part for the plant builder, with
  // stakes where they climb. What was harvested (E.beetRest(id, number, art)) is missing or shorter. Changes B.parts; → B
  const bau = p => ({ hw: (p.h || 1) * (0.92 + 0.16 * h01(p.k, 3)), k: (p.k * 7 + 11) >>> 0 });
  function beet(B, id, doy, E) {
    const P = [],
      L = [];
    let j = 0,
      ph = 0,
      neu = false;
    for (const p of B.parts) {
      if (p.t === 'gruen' && p.kueche) {
        // a kitchen garden in a free bed: built already, without what was harvested; stakes only in the season
        const n0 = j;
        j += p.liste.length;
        const da0 = p.liste
          .map((q, i) => [q, E && E.beetRest ? E.beetRest(id, n0 + i, q.art) : 1])
          .filter(q => q[1] > 0);
        P.push(
          Object.assign({}, p, { liste: da0.map(([q, r]) => (r < 1 ? Object.assign({}, q, { h: q.h * r }) : q)) })
        );
        if (doy) P.push(...stangen(da0.map(q => q[0]).filter(q => da(q.art, doy))));
        neu = true;
        continue;
      }
      if (p.t !== 'pflanze') {
        P.push(p);
        continue;
      }
      const n = j++;
      if (!own(ART, p.art)) {
        P.push(p);
        continue;
      }
      const rest = E && E.beetRest ? E.beetRest(id, n, p.art) : 1;
      if (feiner(p.art)) {
        // its model is the perennials' (gbau/gb_staude.js); pulled it is missing, cut it is shorter all the same
        if (rest < 1) neu = true;
        if (rest > 0) P.push(rest < 1 ? Object.assign({}, p, { h: (p.h || 1) * rest }) : p);
        continue;
      }
      ph = p.ph || ph;
      neu = true;
      if (rest <= 0) continue;
      const [x, y, z] = p.c;
      const q = bau(p);
      L.push({ art: ART[p.art], x, y, z, h: q.hw * rest, k: q.k });
    }
    if (!neu) return B;
    if (L.length) {
      if (doy)
        P.push(
          ...stangen(
            L.filter(q => da(q.art, doy)),
            ph
          )
        );
      P.push({
        t: 'gruen',
        m: 'gruen',
        ph,
        c: [0, 0, 0.3],
        r: Math.hypot(B.o ? B.o.w : 2, B.o ? B.o.d : 2) / 2,
        fein: clamp(Math.sqrt(110 / L.length), 0.4, 1),
        liste: L,
      });
    }
    B.parts = P;
    return B;
  }
  // kind, hw, k: the very plant as it is built, to be drawn alone
  // the plants of a planned thing one can harvest, numbered as beet() does: [{ n, art (a kind of the beds or of the plant data), x, y, z }]
  const ZURUECK = {};
  for (const [a, k] of Object.entries(ART)) ZURUECK[k] = a; // (the beds' names come last: they win)
  ZURUECK.t_minze = 'minze'; // v26-haerte: the mint of the herb bed (gbau/gb_pflanzung.js)
  function pflanzen(B) {
    const out = [];
    let j = 0;
    for (const p of B.parts) {
      if (p.t === 'gruen' && p.kueche)
        for (const q of p.liste)
          out.push({
            n: j++,
            art: ZURUECK[q.art] || q.art,
            x: q.x,
            y: q.y,
            z: q.z,
            h: q.h,
            kind: q.art,
            hw: q.h,
            k: q.k,
          });
      else if (p.t === 'pflanze') {
        const n = j++;
        // (what grows on a roof – natur-haeuser's round house – is out of reach)
        if (p.c[2] < 1.6)
          out.push({ n, art: p.art, x: p.c[0], y: p.c[1], z: p.c[2], h: p.h || 1, kind: ART[p.art], ...bau(p) });
      }
    }
    return out;
  }
  return { ARTEN, ART, STAB, MEHR, fuer, da, liste, beet, garten, sorten, pflanzen, zahl };
})();
if (typeof window !== 'undefined') window.GPKUECHE = GPKUECHE;
