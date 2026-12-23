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
  ],
};
if (typeof window !== 'undefined') window.ROBPROD = ROBPROD;
