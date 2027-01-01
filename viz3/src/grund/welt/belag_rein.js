// ===================== planer: what of a packet is laid on the ground, and its triangles (BELAGREIN, pure) =====================
//   BELAGREIN.dinge(packet) → [{ d: a way or an area for BAUBODEN.netz, fern, von: the packet's own object }]       BELAGREIN.trifft(q, boxes)   does it touch one of the boxes [x0, x1, y0, y1]?
//   BELAGREIN.netz(packet, dinge, { gitter, hoehe, BODEN }) → { position, normal, aBe, aBeT, index } in three's axes (x east, y up, z south) | null
//     aBe: [u, v (metres along the rows; loose things: metres of the site), kind (ARTEN) + which of two that lie on one another is seen (0 … 0.8, the higher one), metres inside the edge (loose things)]
//     aBeT: tone [r, g, b]
export const BELAGREIN = (() => {
  const { hypot, max, min } = Math,
    ARTEN = ['platten', 'pflaster', 'asphalt', 'bord', 'kies', 'splitt', 'erde', 'mulch', 'sand', 'bohlen'],
    LOSE = new Set(['kies', 'splitt', 'erde', 'mulch', 'sand']),
    // from below (bau_boden.js LAGE). Of the same kind, a yard lies over the way that leads onto it
    REIHE = ['sand', 'erde', 'kies', 'splitt', 'mulch', 'asphalt', 'pflaster', 'platten', 'bord', 'bohlen'],
    // what an area is made of (what is missing here is grass, or grows: the ground draws it)
    FLAECHE = { terrasse: 'platten', hof: 'pflaster', parkplatz: 'asphalt', beet: 'beet', sand: 'sand' },
    WEIT = 75; // metres from the middle: beyond it the picture of the ground will do
  const punkte = d => d.umriss || d.linie || [];
  function dinge(P) {
    const U = P.umgebung || {},
      erfunden = (P.quellen || []).some(q => /^erfunden/.test(q.von || '')),
      G = P.grenze || [[0, 0]], // prettier-ignore
      X = G.map(q => q[0]),
      Y = G.map(q => q[1]),
      m = [(min(...X) + max(...X)) / 2, (min(...Y) + max(...Y)) / 2],
      nah = d => punkte(d).some((q, i, L) => (i ? strecke(m, L[i - 1], q) : hypot(q[0] - m[0], q[1] - m[1])) < WEIT),
      // a terrace, a yard: an outline of slabs, of paving, lying on the land as everything planned on it does
      wie = d => {
        if (d.typ !== 'flaeche') return d.linie || d.umriss ? d : null;
        const b = FLAECHE[d.art];
        return !b || !d.umriss ? null : b === 'beet' || b === 'sand' ? d : { typ: 'weg', umriss: d.umriss, belag: d.belag || b, ton: d.ton }; // prettier-ignore
      },
      L = [];
    const nimm = (von, typ, fern) => L.push({ d: wie(typ ? { ...von, typ } : von), fern, von });
    for (const d of P.bestand || []) if (d.typ === 'weg' || d.typ === 'flaeche') nimm(d, '', false);
    if (erfunden) {
      for (const d of U.flaechen || []) if (nah(d)) nimm(d, 'flaeche', true);
      for (const d of U.wege || []) if (nah(d)) nimm(d, 'weg', true);
    }
    return L.filter(q => q.d);
  }
  function strecke(p, a, b) {
    const d = [b[0] - a[0], b[1] - a[1]],
      t = max(0, min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1] || 1)));
    return hypot(a[0] + d[0] * t - p[0], a[1] + d[1] * t - p[1]);
  }
  function trifft({ d }, K) {
    const L = punkte(d),
      r = (d.breite || 0) / 2 + 0.6,
      X = L.map(q => q[0]),
      Y = L.map(q => q[1]);
    return K.some(k => min(...X) - r < k[1] && max(...X) + r > k[0] && min(...Y) - r < k[3] && max(...Y) + r > k[2]);
  }
  function netz(P, L, { gitter, hoehe, BODEN }) {
    const pos = [],
      nor = [],
      be = [],
      ton = [],
      ix = [];
    for (const { d, fern, von } of L) {
      const N = BODEN.netz(d, { gitter, hoehe, paket: P, fein: !fern, fern });
      for (const [name, t] of N.teile) {
        const art = ARTEN.indexOf(name);
        if (art < 0) continue; // (the verge behind a kerb: the lawn is there)
        const k = pos.length / 3,
          n = t.pos.length / 3,
          rang = art + 0.04 * (2 * REIHE.indexOf(name) + (von.umriss ? 1 : 0)),
          lose = LOSE.has(name);
        for (let i = 0; i < n; i++) {
          const j = 3 * i;
          pos.push(t.pos[j], t.pos[j + 2], -t.pos[j + 1]);
          nor.push(t.nor[j], t.nor[j + 2], -t.nor[j + 1]);
          be.push(t.uv[2 * i], t.uv[2 * i + 1], rang, lose ? t.col[j + 1] : 1);
          if (lose) ton.push(t.col[j], t.col[j], t.col[j]);
          else ton.push(t.col[j], t.col[j + 1], t.col[j + 2]);
        }
        for (const i of t.idx) ix.push(k + i);
      }
    }
    if (!ix.length) return null;
    return {
      position: new Float32Array(pos),
      normal: new Float32Array(nor),
      aBe: new Float32Array(be),
      aBeT: new Float32Array(ton),
      index: pos.length / 3 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix),
    };
  }
  return { ARTEN, LOSE, REIHE, dinge, trifft, netz };
})();
