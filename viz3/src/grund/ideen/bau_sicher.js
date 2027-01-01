// ===================== planer: how sure it is that the outline is this pattern (BAUSICHER, pure) =====================
// The eye says how near a picture is to the sentences of every pattern, and the pattern laid over the outline says how well it fits (bau_wahl.js). Both are often right and sometimes wrong, each
// in its own way: a shed fits the outline of a brazier, and a wave of wood is called a lounger. Together they answer one question: which of the patterns that come into question is it, or none of
// them? So every pattern gets a weight out of both, „none of these“ one of its own – the larger the nearer the picture is to something we have no pattern of –, and the shares of all of them
// are one. What is told apart by its outline only (a hut with this roof or that one: bau_muster.js like) counts together: it is a hut, and the best of them is shown.
//   BAUSICHER.wie(book, near, words, found) → 0 … 1: so sure is it that found (bau_wahl.js waehle, with its list) is the thing in the picture, or a close relative of it
// The weights are fitted to outlines of photographs named by hand, one left out at a time (viz3/extra/planer-ideen/werkstatt/muster/einig.py says how, and how often it is right).
export const BAUSICHER = (() => {
  const W = { z: 0.9, deckt: 3.56, erklaert: 2.66, kanten: -1.54, p: 0.95, nichts: 4.05, nein: 0.54 };
  // who is the same kind of thing for the eye, over as many steps as it takes (further off than this it is a neighbour)
  const NAH = 0.8;
  function familien(buch) {
    const F = new Map(buch.map(m => [m.id, m.id])),
      wer = id => (F.get(id) === id || !F.has(id) ? id : wer(F.get(id)));
    for (const { id, like = {} } of buch)
      for (const [k, fern] of Object.entries(typeof like === 'string' ? { [like]: 0 } : like))
        if (fern <= NAH && F.has(k)) F.set(wer(id), wer(k));
    return wer;
  }
  function wie(buch, nah, wort, { m, z, p, deckt, erklaert, kanten, liste }) {
    const wer = familien(buch),
      sagt = q => Math.min(1, Math.max(0, ...Object.entries(q.kinds).map(([k, v]) => v * (wort[k] || 0)))),
      L = liste.filter(e => e[0] !== m.id && e.length > 4).map(([id, , d, e, k, zi]) => ({ id, z: zi, deckt: d, erklaert: e, kanten: k, p: sagt(buch.find(q => q.id === id)) })), // prettier-ignore
      nein = Math.max(-8, ...Object.entries(nah).filter(([k]) => k[0] === '-').map(e => e[1])), // prettier-ignore
      S = [{ id: m.id, z, deckt, erklaert, kanten, p }, ...L].map(e => [wer(e.id), Math.max(-12, e.z) * W.z + e.deckt * W.deckt + e.erklaert * W.erklaert + e.kanten * W.kanten + e.p * W.p]), // prettier-ignore
      s0 = W.nichts + W.nein * nein,
      hoch = Math.max(s0, ...S.map(e => e[1])),
      sie = wer(m.id);
    let [gut, alle] = [0, Math.exp(s0 - hoch)];
    for (const [f, s] of S) {
      const e = Math.exp(s - hoch);
      alle += e;
      if (f === sie) gut += e;
    }
    return gut / alle;
  }
  return { W, wie };
})();
