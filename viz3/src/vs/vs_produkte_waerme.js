// ===================== natur versorgung: things one can buy – Wärme (VSPROD_WAERME, pure data; chat `waerme` fills it) =====================
// key: { name (as sold), her (maker), kl: 'guenstig' | 'solide' | 'sehrgut', eur, datum (when the price was read), url, w: { values of the data sheet } }
// material: [[start of the list's row, € per unit, unit], …] – what is sold by the metre or the piece; annahme: true – no source yet
// w of a stove: kw (Nennwärmeleistung), eta, kg, mass [w, d, h] m, rohr DN mm, abst [side, back] m to what can burn (only where the seller or the maker
// states it; else the 40 cm of the Feuerungsverordnung hold), art 'dauer' | 'speicher', abbrand kWh heat of one load, zu: air from outside possible.
// What a page did not say is in `offen` – the tool tells it, nobody guesses.
const D = '23.12.2026';
export const VSPROD_WAERME = {
  produkte: {
    // ---- stoves for a room ----
    'ofen-klein': {
      name: 'Kaminofen Reuter Orano 3,9 kW',
      her: 'Reuter',
      kl: 'guenstig',
      eur: 399,
      datum: D,
      url: 'https://www.ofenseite.com/kaminofen_4_kw',
      w: { kw: 3.9, eta: 0.78, kg: 75, rohr: 150, art: 'dauer' },
      offen: 'Gewicht und Wirkungsgrad sind Annahmen, der Händler nennt sie nicht.',
    },
    'ofen-stahl': {
      name: 'Kaminofen Haas+Sohn Pico 5 kW',
      her: 'Haas+Sohn',
      kl: 'guenstig',
      eur: 409,
      datum: D,
      url: 'https://www.feuerdepot.de/kaminofen/kaminofen-haas-sohn-pico-5kw/',
      w: { kw: 5, eta: 0.8, kg: 83, mass: [0.5, 0.387, 0.86], rohr: 150, art: 'dauer', zu: true },
      offen: 'War am 23.12.2026 bei diesem Händler nicht bestellbar.',
    },
    'ofen-guss': {
      name: 'Kaminofen Morsø 7443 mit Holzfach 4,3 kW',
      her: 'Morsø',
      kl: 'solide',
      eur: 2834,
      datum: D,
      url: 'https://www.feuerdepot.de/kaminofen/kaminofen-4-kw',
      w: { kw: 4.3, eta: 0.8, kg: 110, rohr: 150, art: 'dauer' },
      offen: 'Gewicht und Wirkungsgrad sind Annahmen, der Händler nennt sie nicht.',
    },
    'ofen-speicher': {
      name: 'Kleinspeicherofen KS1 S 2,4 kW',
      her: 'ofen.online',
      kl: 'sehrgut',
      eur: 5499,
      datum: D,
      url: 'https://www.ofen.online/grundofen-bausatz/produkt/kleinspeicherofen-ks1s.html',
      // 69 000 kJ of one firing = 19 kWh, given off over eight hours
      w: { kw: 2.4, eta: 0.93, kg: 550, mass: [0.52, 0.52, 1.74], rohr: 150, art: 'speicher', abbrand: 19 },
      offen: 'Rohrdurchmesser ist eine Annahme.',
    },
    // ---- cooking, hot water ----
    herd: {
      name: 'Holzherd Wamsler Westminster K 176 F/A 70 5 kW',
      her: 'Wamsler',
      kl: 'solide',
      eur: 1273,
      datum: '22.12.2026',
      url: 'https://geizhals.de/wamsler-westminster-k176-f-a-70-weiss-a829751.html',
      w: { kw: 5, eta: 0.75, kg: 131, mass: [0.7, 0.6, 0.85], rohr: 120, art: 'dauer' },
      offen: 'Wirkungsgrad ist eine Annahme.',
    },
    badeofen: {
      name: 'Badeofen Wittigsthal druckfest 100 l 7,5 kW',
      her: 'Wittigsthal',
      kl: 'solide',
      eur: 1799,
      datum: D,
      url: 'https://www.ofenseite.com/2200266-badeofen-wittigsthal-druckfest-100-l-mit-mischbatterie',
      w: { kw: 7.5, eta: 0.7, kg: 52, l: 100, mass: [0.38, 0.38, 1.53], rohr: 102, art: 'wasser', min: 35 },
      offen: 'Wirkungsgrad ist eine Annahme.',
    },
    'badeofen-einfach': {
      name: 'Badeofen 100 l drucklos Komplettset 7,5 kW',
      her: 'Wittigsthal',
      kl: 'guenstig',
      eur: 1049,
      datum: D,
      url: 'https://www.edingershops.de/Ofenshop/Badeofen/',
      w: { kw: 7.5, eta: 0.7, kg: 50, l: 100, rohr: 102, art: 'wasser', min: 35 },
      offen: 'Gewicht und Wirkungsgrad sind Annahmen.',
    },
    wasserofen: {
      name: 'Kaminofen Justus Island Aqua wasserführend 10 kW',
      her: 'Justus',
      kl: 'solide',
      eur: 2198,
      datum: D,
      url: 'https://www.edingershops.de/Ofenshop/Kaminofen/Wasserfuehrend/',
      w: { kw: 10, wasser: 6, eta: 0.8, kg: 160, rohr: 150, art: 'dauer' },
      offen: 'Gewicht und Wirkungsgrad sind Annahmen.',
    },
    kessel: {
      name: 'Holzvergaserkessel Atmos GS15 15 kW',
      her: 'Atmos',
      kl: 'solide',
      eur: 4011,
      datum: D,
      url: 'https://www.kamdi24.de/holzvergaserkessel-atmos-gs15',
      w: { kw: 15, eta: 0.912, kg: 302, puffer: 825, rohr: 150, art: 'kessel', W: 50 },
      offen: 'Stromverbrauch des Gebläses ist eine Annahme.',
    },
    puffer: {
      name: 'Pufferspeicher Klimaworld 800 l mit Isolierung',
      her: 'Klimaworld',
      kl: 'solide',
      eur: 1187,
      datum: D,
      url: 'https://www.klimaworld.com/products/energie-pufferspeicher-klimaworld-800-liter',
      w: { l: 800, kg: 120, mass: [0.97, 0.97, 1.73] },
    },
    rakete: {
      name: 'Raketenofen Petromax rf33',
      her: 'Petromax',
      kl: 'solide',
      eur: 105,
      datum: D,
      url: 'https://geizhals.de/petromax-raketenofen-rf33-kocher-a2189050.html',
      w: { kg: 6.5, mass: [0.24, 0.24, 0.33] },
    },
    melder: {
      name: 'Kohlenmonoxid-Melder Ei Electronics Ei208D',
      her: 'Ei Electronics',
      kl: 'solide',
      eur: 40,
      datum: '19.10.2026',
      url: 'https://geizhals.de/ei-electronics-ei208d-a1366216.html',
      w: { jahre: 10 },
    },
    // ---- insulation: priced per square metre of the thickness (material rows below) ----
    holzfaser: {
      name: 'Holzfasermatte STEICOflex 036 100 mm',
      her: 'STEICO',
      kl: 'solide',
      eur: 13.4,
      datum: D,
      url: 'https://rueppel.de/Steico-Flex-036-Holzfaser-Daemmmatte-100x1220x575mm',
      w: { lambda: 0.038 },
    },
    zellulose: {
      name: 'Zelluloseflocken STEICOfloc 15-kg-Sack',
      her: 'STEICO',
      kl: 'guenstig',
      eur: 21.6,
      datum: D,
      url: 'https://baunativ-shop.de/STEICO-floc-Zellulose-Einblasdaemmung-15-kg-Sack',
      w: { lambda: 0.039 },
    },
  },
  material: [
    // chimney: the 3 m kit costs 818 € (feuerlandkamine.de, SG Edelstahl DW130, 23.12.2026: through the roof, 25 mm insulation, 7 cm to timber)
    ['Schornstein doppelwandig, Grundpaket 3 m mit Dachdurchführung', 818, 'Satz'],
    ['Schornstein doppelwandig, Verlängerung', 165, 'm'], // Annahme
    ['Rauchrohr Stahl schwarz', 45, 'm'], // Annahme
    ['Funkenschutzplatte', 95, 'Stück'], // Annahme
    ['Hitzeschutzblech mit Luftspalt', 85, 'Stück'], // Annahme
    ['Zuluftrohr DN 150 mit Klappe', 75, 'Satz'], // Annahme
    ['Kohlenmonoxid-Melder', 40, 'Stück'], // geizhals.de Ei208D 36–65 €, 19.10.2026
    ['Abnahme durch den Schornsteinfeger', 150, 'Satz'], // Annahme
    ['Thermische Ablaufsicherung und Sicherheitsgruppe', 220, 'Satz'], // Annahme
    // insulation by thickness: 13,37 €/m² for 10 cm of wood fibre; hemp 10 to 30 €/m² at 10–14 cm (reduco.ai, 2026; Annahme: 16 € for 10 cm);
    // cellulose 21,60 € for 15 kg at 50 kg/m³, that is 7,20 €/m² for 10 cm
    ...[6, 10, 16, 20].flatMap(cm => [
      [`Holzfaser zwischen die Ständer, ${cm} cm`, 1.34 * cm, 'm²'],
      [`Hanf zwischen die Ständer, ${cm} cm`, 1.6 * cm, 'm²'],
      [`Zellulose in die Fächer, ${cm} cm`, 0.72 * cm, 'm²'],
    ]),
    ['Dampfbremse feuchtevariabel mit Klebeband', 4.5, 'm²'], // Annahme
    ['Holzfaserplatte 22 mm als Windschutz', 11, 'm²'], // Annahme
    ['Innenschalung Fichte 15 mm', 16, 'm²'], // Annahme
    ['Zweifachglas', 210, 'm²'], // Annahme
    ['Dreifachglas', 290, 'm²'], // Annahme
    ['Sitzbank aus Lehm und Ziegeln', 380, 'Satz'], // Annahme
    ['Paletten als Unterlage', 5, 'Stück'],
  ],
};
