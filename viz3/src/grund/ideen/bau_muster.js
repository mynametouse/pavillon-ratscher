// ===================== planer: the pattern book (BAUMUSTER, pure) =====================
// What stands in gardens most often, as building plans of our own (bau_plan.js; viz3/extra/planer-ideen/werkstatt/muster/ and plaene/muster/, packed into viz3/planer/blick/). Nobody has to
// understand a picture for these: whichever of them covers the outline best is taken, in the measures and colours of the photograph (bau_wahl.js). A pattern is a plan, and says besides
//   kinds: { concept: 0 … 1 }        what it can be one of, and how typical it is of that
//   looks, like                      how somebody would call a picture of it (English sentences; the eye, id_auge.js, compares the picture with them), and the pattern whose sentences do for it
//                                    too, or { some of them: so much further off }: a shed is a shed for the eye, whether its roof is pitched or flat is told by the outline
//   vary:  { key: [value, …] }       how such things differ, the usual first          a part with "if": "key=value" (or "key=a|b", "key!=a", or a list of these) belongs to that only;
//                                    a part with "n": "key" comes that often, in the room its row takes
//   knots: { y: [height, lowest, highest] }      a height that is not the same in all of them – the seat, the eaves: what is below and above it gives way
//   give: [broad, deep]              how much they differ in their measures (0.1: a chair, hardly; 0.4: a raised bed, as one likes)
//   turns: how many degrees one has to go round until it looks the same again (180: front and back alike, 90: a square, 1: round; then it stays as deep as broad); none: 360
//   BAUMUSTER.vorgabe(m) → { key: the usual value }      plan(m, choice) → the plan of this one      andere(m, choice, key) → [choice, …] with this one thing changed
//   BAUMUSTER.fuer(book, { id: how near }) → [{ m, z }], the nearest first; [] when the picture shows something there is no pattern of – a figure, a shrub (their ids begin with „-“)
export const BAUMUSTER = (() => {
  const KEIN = 1.2; // so much nearer has to be what we have no pattern of
  const gilt = (q, wahl) =>
    [q].flat().every(s => {
      const [, k, nicht, v] = /^(\w+)(!?)=(.+)$/.exec(s) || [];
      return !k || v.split('|').includes(String(wahl[k])) !== !!nicht;
    });
  const vorgabe = m => Object.fromEntries(Object.entries(m.vary || {}).map(([k, L]) => [k, L[0]]));
  function teile(L, wahl) {
    return L.filter(p => !p.if || gilt(p.if, wahl)).map(({ if: _, n, ...p }) => {
      if (n === undefined || !(wahl[n] > 1) || !p.repeat || !p.repeat.step) return p;
      // (as many as that between the first and the last)
      const k = (p.repeat.n - 1) / (wahl[n] - 1);
      return { ...schmal(p, k), repeat: { n: +wahl[n], step: p.repeat.step.map(v => v * k) } };
    });
  }
  // (boards that lie close, as slats and pales do, share their room: six are narrower than four, or there would be one closed plate. Rafters and rungs with much air between them stay as thick)
  function schmal(p, k) {
    const s = p.repeat.step.map(Math.abs),
      i = s.indexOf(Math.max(...s)),
      dicht = b => b > 0.5 * s[i];
    if (p.is === 'box' && p.size && dicht(p.size[i])) return { ...p, size: p.size.map((v, j) => (j === i ? v * k : v)) };
    if (p.is !== 'plate' || p.rot || i !== 0) return p;
    const x = p.outline.map(q => q[0]),
      [u0, u1] = [Math.min(...x), Math.max(...x)],
      um = (u0 + u1) / 2;
    return dicht(u1 - u0) ? { ...p, outline: p.outline.map(([u, ...r]) => [um + (u - um) * k, ...r]) } : p;
  }
  function plan({ id, kinds, vary, knots, give, turns, looks, like, ...p }, wahl) {
    return {
      ...p,
      kind: Object.keys(kinds)[0],
      groups: Object.fromEntries(Object.entries(p.groups || {}).map(([k, L]) => [k, teile(L, wahl)])),
      parts: teile(p.parts, wahl),
    };
  }
  const andere = (m, wahl, k) => m.vary[k].filter(v => v !== wahl[k]).map(v => ({ ...wahl, [k]: v }));
  function fuer(buch, nah) {
    const wie = ({ id, like = {} }) => Math.max(nah[id] ?? -99, ...Object.entries(typeof like === 'string' ? { [like]: 0 } : like).map(([k, v]) => (nah[k] ?? -99) - v)), // prettier-ignore
      L = buch.map(m => ({ m, z: wie(m) })).filter(e => e.z > -30).sort((a, b) => b.z - a.z), // prettier-ignore
      kein = Math.max(-99, ...Object.entries(nah).filter(([k]) => k[0] === '-').map(e => e[1])); // prettier-ignore
    return L.length && L[0].z > kein - KEIN ? L : [];
  }
  return { vorgabe, plan, andere, fuer };
})();
