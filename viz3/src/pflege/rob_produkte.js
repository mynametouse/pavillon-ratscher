// ===================== v25-roboter: what the garden's helpers cost (ROBPROD, data – pure, imports nothing) =====================
// Read by vs/vs_produkte.js as the products of the three trades are. No brands: kinds of devices with a usual price (assumed, 12/2026, unless a page is
// named), as pflege/pf_geraete.js tells it in ranges.
//   produkte: { key: { name, kl: 'guenstig' | 'solide' | 'sehrgut', eur, datum, url, annahme } }      material: [[beginning of a row, €, unit] …]
export const ROBPROD = {
  produkte: {},
  material: [
    ['Lärchenlatten und Bretter für das Stationsdach', 46, 'Satz'],
    ['Teichfolie, Drainmatte und Substrat für das Stationsdach', 28, 'Satz'],
    ['Fetthenne als Matte', 32, 'm²'],
  ],
};
if (typeof window !== 'undefined') window.ROBPROD = ROBPROD;
