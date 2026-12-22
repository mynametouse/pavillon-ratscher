// ===================== natur versorgung: things one can buy – Wasser (VSPROD_WASSER, pure data; chat `wasser` fills it) =====================
// key: { name (as sold), her (maker), kl: 'guenstig' | 'solide' | 'sehrgut', eur, datum (when the price was read), url, w: { values of the data sheet } }
// material: [[start of the list's row, € per unit, unit], …] – what is sold by the metre or the piece; annahme: true – no source yet
export const VSPROD_WASSER = {
  produkte: {},
  material: [
    // assumptions of the core until the chat puts in what it found
    ['Untergestell', 35, 'Satz'],
    ['Wassertank 200 l', 120, 'Stück'],
  ],
};
