// what test/unit/fixtures/garten_bauten.mjs shall keep silent for the rooms' light: the day's sky and the garden's one lamp (they pull in the whole page)
globalThis.STUMM_DAZU = {
  'time/daynight.js': { DN: '{ active: false, state: null, giWant: () => ({ a: "day", b: null, k: 0 }) }' },
  'garden/garten_in.js': { GARTEN: '{ isOn: () => false, cur: () => null, set() {} }' },
};
