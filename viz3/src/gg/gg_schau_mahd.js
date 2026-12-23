// ===================== natur-trupp: the building site is mown (GGMAHD, no three.js) =====================
// Nobody builds in a meadow that stands knee-high: beams and floor vanished in it. As long as somebody builds – watched or by hand – the grass is
// short two metres round the building and a step round the stacks, the saw and the table, and in between where one walks. The meadow itself is
// not touched: the vegetation template is told for the time that another kind grows there (window.SITE_KLASSE, bewuchs/bw_karte.js), afterwards
// it stands as before. Paths and beds stay what they are (nur: only lawns and meadows are cut, once bewuchs/bw_karte.js knows it – natur-jahre).
//   flaeche(P, zuOrt, grenze) → outlines [[[x, y] …] …] in site metres (pure): not beyond the border of the plot – there is the neighbour's
//                    meadow, there is the road –, unless the building itself stands there
//   an(B, grenze, vorher)   B: the stage (gg/gg_schau_kern.js), grenze: [[x, y] …] | null   aus()
//   kahl() → where nothing grows just now for something planned there. Asked before the finished thing is hidden and handed to an(): gravel,
//                    slabs, a pond lie on the ground itself – there the turf is gone from the beginning, or blades would stand through them
export const GGMAHD = (() => {
  const ID = 'schau:mahd',
    UM = 2, // m round the building
    AN = 0.8, // … round what lies ready
    RASEN = 17, // a turf mown every few days, 3–5 cm (bewuchs/bw_arten.js sportrasen; 1 would be Falko's own lawn, which grows until he mows it)
    WAECHST = [1, 2, 3, 4, 5, 6, 7, 10, 12, 15, 16, 18]; // what is cut: lawns and meadows – no beds, no field, no reeds at the brook
  // the convex outline of some points, counter-clockwise
  function huelle(L) {
    const P = L.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]),
      seite = Q => {
        const H = [];
        for (const p of Q) {
          while (H.length > 1) {
            const a = H[H.length - 2],
              b = H[H.length - 1];
            if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-9) break;
            H.pop();
          }
          H.push(p);
        }
        H.pop();
        return H;
      };
    return [...seite(P), ...seite(P.reverse())];
  }
  // the part of the outline G (any) inside the convex outline H (counter-clockwise)
  function schnitt(G, H) {
    let L = G;
    for (let i = 0; i < H.length && L.length; i++) {
      const a = H[i],
        b = H[(i + 1) % H.length],
        links = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]),
        N = [];
      for (let k = 0; k < L.length; k++) {
        const p = L[k],
          q = L[(k + 1) % L.length],
          u = links(p),
          v = links(q);
        if (u >= 0) N.push(p);
        if (u >= 0 !== v >= 0) N.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]);
      }
      L = N;
    }
    return L.length > 2 ? L : null;
  }
  const drin = (P, x, y) => {
    let d = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
        d = !d;
    return d;
  };
  function flaeche(P, zuOrt, grenze) {
    const [x0, x1, y0, y1] = P.bau,
      um = r =>
        [
          [x0 - r, y0 - r],
          [x1 + r, y0 - r],
          [x1 + r, y1 + r],
          [x0 - r, y1 + r],
        ].map(p => zuOrt(p[0], p[1])),
      L = um(UM);
    for (const q of P.stapel)
      for (const u of [-1, 1])
        for (const d of [-q.d - AN, AN]) {
          const s = q.stell0(u * (q.w / 2 + AN), d);
          L.push(zuOrt(s[0], s[1]));
        }
    const H = huelle(L);
    if (!grenze || grenze.length < 3) return [H];
    const innen = schnitt(grenze, H),
      raus = um(0).some(p => !drin(grenze, p[0], p[1]));
    return [innen, raus ? huelle(um(UM)) : null].filter(Boolean);
  }
  const kahl = () => {
    const G = window.GRASS;
    // (pad: the houses of today, garden/grass.js)
    return G && G.footRects
      ? G.footRects()
          .filter(q => q.pad == null)
          .map(q => q.r)
      : [];
  };
  // does more than a quarter of it lie flat on the ground?
  function flach(P) {
    const [x0, x1, y0, y1] = P.bau;
    let m2 = 0;
    for (const T of P.W.teile) {
      if (T.hilf || !P.gesetzt.has(T.id)) continue;
      const b = P.M.get(T.id).box;
      if (b[5] > 0.005 && b[5] < 0.13) m2 += (b[1] - b[0]) * (b[3] - b[2]);
    }
    return m2 > 0.25 * (x1 - x0) * (y1 - y0);
  }
  let blank = 0; // how many places are kept bare for it
  const sag = () => {
    const G = window.GRASS;
    if (G && G.onFoot) G.onFoot();
  };
  function aus() {
    for (; blank > 0; blank--) window.GRASS.bare(ID + ':' + blank, null);
    const K = window.SITE_KLASSE,
      i = K ? K.findIndex(q => q.id === ID) : -1;
    if (i < 0) return false;
    K.splice(i, 1);
    sag();
    return true;
  }
  function an(B, grenze = null, vorher = []) {
    aus();
    if (vorher.length && flach(B.P)) {
      const da = new Set(kahl());
      for (const r of vorher) if (!da.has(r)) window.GRASS.bare(ID + ':' + ++blank, r);
    }
    const PP = flaeche(B.P, B.zuOrt, grenze),
      xs = PP.flatMap(P => P.map(p => p[0])),
      ys = PP.flatMap(P => P.map(p => p[1]));
    if (!PP.length || ![...xs, ...ys].every(Number.isFinite)) return false;
    // (the list is others' too: added to it, never replaced)
    (window.SITE_KLASSE = window.SITE_KLASSE || []).push({
      id: ID,
      r: { PP },
      k: RASEN,
      nur: WAECHST,
      rang: 9, // over whatever is planned there
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      y0: Math.min(...ys),
      y1: Math.max(...ys),
    });
    sag();
    return true;
  }
  return { an, aus, flaeche, flach, kahl, ID };
})();
if (typeof window !== 'undefined') window.GGMAHD = GGMAHD;
