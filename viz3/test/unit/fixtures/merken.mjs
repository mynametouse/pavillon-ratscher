// The big loops over the whole catalogue ask for the same building several times in a row: as parts, as list, as phases, as cutting list, as
// booklet. merken(GBBAU) keeps the last few results of GBBAU.build, so each building is made once (23.12.2026: the unit tests had grown to
// 400 s on GitHub, most of it building). Only for tests that read a building and do not change it; a test proves that below.
export function merken(BAU, n = 24) {
  const bau = BAU.build,
    M = new Map();
  BAU.build = function (typ, o, ...mehr) {
    if (mehr.length) return bau.call(BAU, typ, o, ...mehr);
    const k = typ + ' ' + JSON.stringify(o === undefined ? null : o);
    let B = M.get(k);
    if (B === undefined) B = bau.call(BAU, typ, o);
    else M.delete(k); // (used again: moves to the end, the oldest goes first)
    M.set(k, B);
    if (M.size > n) M.delete(M.keys().next().value);
    return B;
  };
  return BAU;
}
