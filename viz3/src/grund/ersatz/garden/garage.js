// planer: the old garage of the other garden is „away“ here (gbau/gb_bestand.js, gb_umbau.js, audio/klang_haus.js, gg/gg_szenen.js ask for it by name)
export const GARAGE = {
  stand: 'weg',
  off: true,
  n: 0,
  leaves: [],
  angedockt: false,
  neben: null,
  blech: 0x8d9196,
  lage: () => ({ cx: 0, cy: 0, c: 1, s: 0 }),
  recht: () => null,
  headOf: () => 0,
  entwurf: () => false,
  raeume() {},
  dock() {},
  anstrich() {},
  inside: () => false,
};
