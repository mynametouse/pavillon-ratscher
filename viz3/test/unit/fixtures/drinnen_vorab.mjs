// what test/unit/fixtures/garten_bauten.mjs shall keep silent for the rooms' light: the day's sky and the garden's one lamp (they pull in the whole page)
globalThis.STUMM_DAZU = {
  'time/daynight.js': { DN: '{ active: false, state: null, giWant: () => ({ a: "day", b: null, k: 0 }) }' },
  'time/abend.js': { ABEND: '{ an: false, drin: false, hand: null, nacht: false, dunkel: 0, tief: 0, glut: 0, haus: 0, mal: 0, nr: 0 }' }, // v26
  'garden/garten_in.js': { GARTEN: '{ isOn: () => false, cur: () => null, set() {} }' },
};
