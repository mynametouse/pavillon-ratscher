// ===================== planer: the pattern book (BAUMUSTER, pure) =====================
// What stands in gardens most often, as building plans of our own (bau_plan.js; viz3/extra/planer-ideen/werkstatt/muster/ and plaene/muster/, packed into viz3/planer/blick/). Nobody has to
// understand a picture for these: whichever of them covers the outline best is taken, in the measures and colours of the photograph (bau_wahl.js). A pattern is a plan, and says besides
//   kinds: { concept: 0 … 1 }        what it can be one of, and how typical it is of that
//   looks, like                      how somebody would call a picture of it (English sentences; the eye, id_auge.js, compares the picture with them), and the pattern whose sentences do for it
//                                    too, or { some of them: so much further off }: a shed is a shed for the eye, whether its roof is pitched or flat is told by the outline
//   vary:  { key: [value, …] }       how such things differ, the usual first          a part with "if": "key=value" (or "key=a|b", "key!=a", or a list of these) belongs to that only;
//                                    a part with "n": "key" comes that often, in the room its row takes. The key need not stand in vary: then it is as many as the plan has, or as many as one can
//                                    count in the picture; choice["key_"]: which share of a step one of them takes, when the picture shows that too
//   knots: { y: [height, lowest, highest] }      a height that is not the same in all of them – the seat, the eaves: what is below and above it gives way
//   give: [broad, deep]              how much they differ in their measures (0.1: a chair, hardly; 0.4: a raised bed, as one likes)
//   turns: how many degrees one has to go round until it looks the same again (180: front and back alike, 90: a square, 1: round; then it stays as deep as broad); none: 360
//   behind: true                     people photograph it from behind, too: the bench with its view of the lake
//   a part with o: 1                 belongs to a door or a window. Where they are says the picture (bau_wand.js), then these are left out, and the holes of its walls with them
//   BAUMUSTER.vorgabe(m) → { key: the usual value }      plan(m, choice, true) → the plan of this one (true: without its doors and windows)      andere(m, choice, key) → [choice, …] with this one thing changed
//   BAUMUSTER.fuer(book, { id: how near }) → [{ m, z }], the nearest first; [] when the picture shows something there is no pattern of – a figure, a shrub (their ids begin with „-“)
export const BAUMUSTER = (() => {
  const KEIN = 1.2; // so much nearer has to be what we have no pattern of
  const gilt = (q, wahl) =>
    [q].flat().every(s => {
      const [, k, nicht, v] = /^(\w+)(!?)=(.+)$/.exec(s) || [];
      return !k || v.split('|').includes(String(wahl[k])) !== !!nicht;
    });
  const vorgabe = m => Object.fromEntries(Object.entries(m.vary || {}).map(([k, L]) => [k, L[0]]));
  function teile(L, wahl, ohne) {
    return L.filter(p => (!p.if || gilt(p.if, wahl)) && !(ohne && p.o)).map(({ if: _, o, n, ...p }) => {
      if (n === undefined || !(wahl[n] > 1) || !p.repeat || !p.repeat.step) return p;
      // (as many as that between the first and the last)
      const k = (p.repeat.n - 1) / (wahl[n] - 1),
        weg = Math.hypot(...p.repeat.step),
        voll = wahl[n + '_'];
      // (as broad as the picture shows it, if not ten times. Else boards that lie close, as slats and pales do, share their room: six are narrower than four, or there would be one closed
      // plate. Rafters and rungs with much air between them stay as thick)
      return {
        ...laengs(p, ist => (voll ? Math.min(2.6, Math.max(0.4, (voll * weg * k) / ist)) : ist > 0.5 * weg ? k : 1)),
        repeat: { n: +wahl[n], step: p.repeat.step.map(v => v * k) },
      };
    });
  }
  // one of a row, so many times as broad along it (f: of what it is now). A part turned far round stays as it is
  function laengs(p, f) {
    const s = p.repeat.step.map(Math.abs),
      e = s.indexOf(Math.max(...s));
    if ((p.rot || []).some((w, i) => i !== e && Math.abs(w) > 30)) return p;
    if (p.is === 'box' && p.size) return { ...p, size: p.size.map((v, i) => (i === e ? v * f(v) : v)) };
    const ebene = p.is === 'plate' && p.outline && { front: [0, 1], side: [2, 1] }[p.plane || 'front'];
    if (!ebene) return p;
    const i = ebene.indexOf(e);
    if (i < 0) return p.thick ? { ...p, thick: p.thick * f(p.thick) } : p;
    const V = p.outline.map(q => q[i]),
      [a, b] = [Math.min(...V), Math.max(...V)],
      [um, g] = [(a + b) / 2, f(b - a)];
    return { ...p, outline: p.outline.map(q => q.map((v, j) => (j === i ? um + (v - um) * g : v))) };
  }
  function plan({ id, kinds, behind, vary, knots, give, turns, looks, like, ...p }, wahl, ohne = false) {
    return {
      ...p,
      kind: Object.keys(kinds)[0],
      groups: Object.fromEntries(Object.entries(p.groups || {}).map(([k, L]) => [k, teile(L, wahl)])),
      parts: teile(p.parts, wahl, ohne).map(({ holes, ...q }) => (holes && !ohne ? { ...q, holes } : q)),
    };
  }
  // the rows whose number is not fixed, as they are in this one: how many it has is counted in the picture (bau_wahl.js)      → [{ k: what the number is called, teil: the part }]
  const reihen = (m, wahl) => m.parts.filter(p => p.n && p.repeat && p.repeat.step && (!p.if || gilt(p.if, wahl))).map(p => ({ k: p.n, teil: teile([p], wahl)[0] })); // prettier-ignore
  const andere = (m, wahl, k) => m.vary[k].filter(v => v !== wahl[k]).map(v => ({ ...wahl, [k]: v }));
  function fuer(buch, nah) {
    const wie = ({ id, like = {} }) => Math.max(nah[id] ?? -99, ...Object.entries(typeof like === 'string' ? { [like]: 0 } : like).map(([k, v]) => (nah[k] ?? -99) - v)), // prettier-ignore
      L = buch.map(m => ({ m, z: wie(m) })).filter(e => e.z > -30).sort((a, b) => b.z - a.z), // prettier-ignore
      kein = Math.max(-99, ...Object.entries(nah).filter(([k]) => k[0] === '-').map(e => e[1])); // prettier-ignore
    return L.length && L[0].z > kein - KEIN ? L : [];
  }
  return { vorgabe, plan, andere, reihen, fuer };
})();
