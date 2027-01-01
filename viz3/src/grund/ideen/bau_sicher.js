// ===================== planer: how sure it is that the outline is this pattern (BAUSICHER, pure) =====================
// The eye says how near a picture is to the sentences of every pattern, and the pattern laid over the outline says how well it fits (bau_wahl.js). Both are often right and sometimes wrong, each
// in its own way: a shed fits the outline of a brazier, and a wave of wood is called a lounger. Together they answer one question: which of the patterns that come into question is it, or none of
// them? So every pattern gets a weight out of both, „none of these“ one of its own – the larger the nearer the picture is to something we have no pattern of –, and the shares of all of them
// are one. What is told apart by its outline only (a hut with this roof or that one: bau_muster.js like) counts together: it is a hut, and the best of them is shown.
//   BAUSICHER.wie(book, near, words, found) → 0 … 1: so sure is it that found (bau_wahl.js waehle, with its list) is the thing in the picture, or a close relative of it
// The weights belong to the eye (viz3/planer/blick/auge-….onnx): fitted to 117 outlines of photographs named by hand, a tenth left out at a time (viz3/extra/planer-ideen/werkstatt/muster/
// einig.py). Above 0.8 it was right in 38 of 38, above 0.5 in 57 of 65.
//   BAUSICHER.gegen(book, words, pattern) → 0 … 1: what else the eye sees there, the likeliest concept that has patterns of its own, all of them of another kind than this one. A shepherd's
//     wagon whose wheels are in the shade lies under a hut as well as a hut does, and the eye says „hut“ and „wagon“ alike
//   BAUSICHER.hat(book) → the concepts that have patterns of their own: where the eye says one of those and the outline is none of them, its name is a guess
export const BAUSICHER = (() => {
  const W = { z: 1.06, deckt: 7.43, erklaert: 2.65, kanten: 5.52, p: 1.55, nichts: 5.88, nein: 0.5 };
  // (edges that lie better than this are in no photograph: a lamp post on a plain ground is no bench because all three of its edges are where a bench has some)
  const KANTEN = 0.45;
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
      S = [{ id: m.id, z, deckt, erklaert, kanten, p }, ...L].map(e => [wer(e.id), Math.max(-12, e.z) * W.z + e.deckt * W.deckt + e.erklaert * W.erklaert + Math.min(KANTEN, e.kanten) * W.kanten + e.p * W.p]), // prettier-ignore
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
  const hat = buch => [...new Set(buch.flatMap(q => Object.keys(q.kinds).filter(c => q.kinds[c] >= 0.95)))];
  function gegen(buch, wort, m) {
    const wer = familien(buch),
      sie = wer(m.id),
      eigen = new Set(buch.filter(q => wer(q.id) === sie).flatMap(q => Object.keys(q.kinds)));
    return Math.max(
      0,
      ...hat(buch)
        .filter(c => !eigen.has(c))
        .map(c => wort[c] || 0)
    );
  }
  return { W, wie, gegen, hat };
})();
