// ===================== planer: gathered pictures, what of it can be reckoned without the garden (IDREIHEN) =====================
//   IDREIHEN.guete(sicher, haelt)    how well a body turned out: 2 good, 1 in doubt (shown, and said so), 0 nothing one would want to see. sicher: how sure its name is from its final
//                                    outline, haelt: how well one still sees from both its sides what it is (id_finden.js wie, haelt), each 0 … 1
//   IDREIHEN.reihen(L)               [{ w, h, d }] → [{ x, y }]: side by side, the tall ones behind, seen from y → ∞; x to the right, metres
export const IDREIHEN = (() => {
  // Measured on 56 photographs, 32 of single things and 24 of whole gardens: the good bodies have 0.7 and more in both together, the crooked ones less than 0.6. (Two good ones lie below:
  // an oven whose arch alone it knows, a bird bath.) What nobody recognises from its sides at all is a mere front, however sure its name
  const guete = (sicher, haelt) => (sicher + haelt < 0.45 ? 0 : sicher + haelt < 0.65 || haelt < 0.13 ? 1 : 2);

  // side by side like a small show: the tall ones stand behind, in front what one would not see there; between two of them one can walk
  function reihen(L) {
    const LUFT = 0.75,
      I = L.map((e, i) => i).sort((p, q) => L[q].h * L[q].w - L[p].h * L[p].w || p - q),
      flaeche = L.reduce((s, e) => s + (e.w + LUFT) * (Math.max(e.d, 0.5) + LUFT), 0),
      breit = Math.max(Math.sqrt(flaeche * 2.1), ...L.map(e => e.w + LUFT)),
      R = [];
    for (const i of I) {
      let r = R[R.length - 1];
      if (!r || r.w + L[i].w + LUFT > breit * 1.12) R.push((r = { w: 0, d: 0, L: [] }));
      r.L.push(i);
      r.w += L[i].w + LUFT;
      r.d = Math.max(r.d, L[i].d);
    }
    const P = [];
    let y = 0;
    for (const r of R) {
      // (the largest of a row in its middle, the others to both sides)
      const M = [];
      r.L.forEach((i, n) => (n % 2 ? M.push(i) : M.unshift(i)));
      let x = -(r.w - LUFT) / 2;
      for (const i of M) {
        P[i] = { x: x + L[i].w / 2, y: y + r.d / 2 };
        x += L[i].w + LUFT;
      }
      y += r.d + LUFT + 0.25;
    }
    const mitte = (y - LUFT - 0.25) / 2;
    return P.map(p => ({ x: Math.round(p.x * 100) / 100, y: Math.round((p.y - mitte) * 100) / 100 }));
  }
  return { guete, reihen };
})();
