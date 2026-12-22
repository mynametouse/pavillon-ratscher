// ===================== natur versorgung: things one can buy – Strom (VSPROD_STROM, pure data; chat `strom` fills it) =====================
// key: { name (as sold), her (maker), kl: 'guenstig' | 'solide' | 'sehrgut', eur, datum (when the price was read), url, w: { values of the data sheet } }
// material: [[start of the list's row, € per unit, unit], …] – what is sold by the metre or the piece; annahme: true – no source yet
export const VSPROD_STROM = {
  produkte: {},
  material: [
    // assumptions of the core until the chat puts in what it found
    ['Powerstation 1 kWh', 800, 'Stück'],
    ['Ladekabel und Verlängerung', 40, 'Satz'],
    ['Modulgestell', 60, 'Stück'],
    ['Solarmodul 440 Wp', 90, 'Stück'],
  ],
};
