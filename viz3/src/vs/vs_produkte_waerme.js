// ===================== natur versorgung: things one can buy – Wärme (VSPROD_WAERME, pure data; chat `waerme` fills it) =====================
// key: { name (as sold), her (maker), kl: 'guenstig' | 'solide' | 'sehrgut', eur, datum (when the price was read), url, w: { values of the data sheet } }
// material: [[start of the list's row, € per unit, unit], …] – what is sold by the metre or the piece; annahme: true – no source yet
export const VSPROD_WAERME = {
  produkte: {},
  material: [
    // assumptions of the core until the chat puts in what it found
    ['Bodenplatte', 70, 'Stück'],
    ['Kaminofen 5 kW', 900, 'Stück'],
  ],
};
