// ===================== v25-roboter: what the garden's helpers cost (ROBPROD, data – pure, imports nothing) =====================
// Read by vs/vs_produkte.js as the products of the three trades are. No brands: kinds of devices with a usual price (assumed, 12/2026, unless a page is
// named), as pflege/pf_geraete.js tells it in ranges.
//   produkte: { key: { name, kl: 'guenstig' | 'solide' | 'sehrgut', eur, datum, url, annahme } }      material: [[beginning of a row, €, unit] …]
export const ROBPROD = {
  produkte: {
    'rob-beet': {
      name: 'Beetroboter als Bausatz (Portal, Motoren, Steuerung, vier Werkzeuge)',
      kl: 'sehrgut',
      eur: 2900,
      datum: '12/2026',
      url: '',
      annahme: true,
    },
  },
  material: [
    ['Lärchenlatten und Bretter für das Stationsdach', 46, 'Satz'],
    ['Teichfolie, Drainmatte und Substrat für das Stationsdach', 28, 'Satz'],
    ['Fetthenne als Matte', 32, 'm²'],
    ['Schiene aus Aluminium mit Zahnriemen', 26, 'm'],
    ['Lärchenbohlen 38 mm für das Beet', 48, 'm²'],
    ['Noppenfolie für das Beet', 3.5, 'm²'],
    ['Erde, Kompost, Häcksel für das Beet', 45, 'm³'],
    ['Jungpflanzen und Samen für das Beet', 7, 'm²'],
    ['Magnetventil mit Schlauch und Kupplungen', 38, 'Satz'],
    ['Lärchenbretter und Zinkblech für die Truhe', 95, 'Satz'],
    ['Filter, Druckminderer und Absperrhahn', 58, 'Satz'],
    ['Magnetventil 24 V mit Verschraubung', 24, 'Stück'],
    ['Gießuhr für vier Kreise', 110, 'Stück'],
    ['Gießuhr für sechs Kreise', 135, 'Stück'],
    ['Mast aus verzinktem Rohr mit Punktfundament', 38, 'Stück'],
    ['Wetterfühler für Regen, Wind und Wärme', 145, 'Satz'],
    ['Funkkasten mit Solarmodul und Akku', 95, 'Stück'],
    ['Bodenfeuchtefühler mit Kabel', 28, 'Stück'],
    ['PE-Rohr 16 mm für Mikrosprüher', 0.7, 'm'],
    ['Filter und Druckminderer für Mikrosprüher', 24, 'Satz'],
    ['Mikrosprüher mit Stab und Schlauch', 3.2, 'Stück'],
    ['Robinienpfähle, geschält und gespitzt', 7.5, 'Stück'],
    ['Erntenetz mit Randseil', 3.2, 'm²'],
    ['Rinne aus Lärche mit zwei Böcken', 22, 'Stück'],
    ['Obstkiste', 9, 'Stück'],
    ['Rollsammler mit Stiel', 29, 'Stück'],
    ['Beerenkamm', 14, 'Stück'],
    ['Dachfenster fürs Glashaus mit Rahmen', 95, 'Stück'],
    ['Fensteröffner mit Wachszylinder', 45, 'Stück'],
    ['Schattentuch auf Spanndrähten', 9, 'm²'],
    ['Umluftgebläse 15 W', 55, 'Stück'],
  ],
};
if (typeof window !== 'undefined') window.ROBPROD = ROBPROD;
