// ===================== v25-stimmig 2: what one looks at from a seat (GBBLICKRAT, pure) =====================
// The ready-made gardens turn their seats to something worth looking at (gb_ideen_raum.js). A bench somebody sets by hand looks wherever it happened to be turned –
// on this plot mostly at the neighbours' yard. Five rays from the seat, eleven degrees apart, say what the eye meets: a goal it passes (water, fire, an arch, the
// brook, flowers) and what ends it (a tree, a house, a hedge, the yard, nothing at all).
//   GBBLICKRAT.sieh(p, a, W)  → { hof: 0 … 1 how much of the view ends in the yard, ziel: { art, name, d } | null, note }     a: compass direction
//   GBBLICKRAT.rat(p, a, W)   → { hier, besser: { a, sieh } | null }                                     besser: only when turning is worth it
//   GBBLICKRAT.wohin(ziel)    „auf den Teich“ …        .wer(ziel)  „der Teich“ …
//   W: { neigh: [outline], bauten: [{ key, foot }], baeume: [{ x, y, r, art }], ziele: [{ art, P } | { art, x, y, r }], hecken: [outline], bach: [[x, y] …] }
// Used by gg/gg_blick.js in the properties of a bench or a lounger; computed for the one that is chosen, never for all.
// (planer-pruefer: what stands „am Bach“ in the words only where a brook runs – SITE.amBach, grund/grund_ort.js; a garden that does not say has one)
const BACH = typeof window === 'undefined' || !window.SITE || window.SITE.amBach !== false;
export const GBBLICKRAT = (() => {
  const RAD = Math.PI / 180,
    STRAHL = [
      [-22, 0.6],
      [-11, 0.9],
      [0, 1],
      [11, 0.9],
      [22, 0.6],
    ],
    WEIT = 48,
    // what a goal is worth, and how it is called: [worth, „man schaut …“, „vor einem läge …“]
    ART = {
      teich: [5, 'auf den Teich', 'der Teich'],
      feuer: [4, 'ins Feuer', 'das Feuer'],
      bogen: [4, 'auf den Rosenbogen', 'der Rosenbogen'],
      bach: [4, 'zum Bach', 'der Bach'],
      spiel: [3, 'auf die Spielwiese', 'die Spielwiese'],
      huegel: [2.8, 'auf den Blumenhügel', 'der Blumenhügel'],
      beet: [2.6, 'in die Blumen', 'ein Blumenbeet'],
      apple: [2.8, 'auf den alten Apfelbaum', 'der alte Apfelbaum'],
      cherry: [2.8, 'auf den alten Kirschbaum', 'der alte Kirschbaum'],
      alder: [2.4, 'auf die große Erle', 'die große Erle'],
      willow: BACH ? [2.6, 'auf die Weide am Bach', 'die Weide am Bach'] : [2.6, 'auf die Weide', 'die Weide'],
      gehoelz: [2.2, 'in Büsche und Bäume', 'Büsche und Bäume'],
      wiese: [2, 'in die Wiese', 'die Wiese'],
      weite: [1.6, 'in die Weite', 'der weite Blick'],
      hecke: [0.8, 'auf die Hecke', 'die Hecke'],
      haus: [0.5, 'auf eine Wand', 'eine Wand'],
      hof: [0, 'auf den Nachbarhof', 'der Nachbarhof'],
    },
    // the houses of today by name
    HAUS = {
      bungalow: 'auf den Bungalow',
      holzhaus: 'auf das Holzhaus',
      garage: 'auf die Garage',
      werkstatt: 'auf die Werkstatt',
      washhouse: 'auf das Waschhaus',
      greenhouse: 'auf das Gewächshaus',
      carport: 'auf den Carport',
    };
  function drin(P, x, y) {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i],
        b = P[j];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function linieD(L, x, y) {
    let d = Infinity;
    for (let i = 0; i + 1 < L.length; i++) {
      const [ax, ay] = L[i],
        dx = L[i + 1][0] - ax,
        dy = L[i + 1][1] - ay,
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    }
    return d;
  }
  // one ray: the first goal it passes and what ends it
  function strahl(p, a, W) {
    const u = [Math.sin(a * RAD), Math.cos(a * RAD)];
    let ziel = null;
    for (let t = 1.2; t < WEIT; t += 0.4) {
      const x = p[0] + u[0] * t,
        y = p[1] + u[1] * t;
      if (!ziel && t < 24) {
        const z = (W.ziele || []).find(q => (q.P ? drin(q.P, x, y) : Math.hypot(q.x - x, q.y - y) < (q.r || 0.8)));
        if (z) ziel = { art: z.art, d: t };
        else if ((W.bach || []).length > 1 && linieD(W.bach, x, y) < 1.4) ziel = { art: 'bach', d: t };
      }
      for (const b of W.bauten || []) if (drin(b.foot, x, y)) return { ziel, ende: { art: 'haus', key: b.key, d: t } };
      for (const h of W.hecken || []) if (drin(h, x, y)) return { ziel, ende: { art: 'hecke', d: t } };
      for (const b of W.baeume || [])
        // (who sits under a crown looks out from under it)
        if (Math.hypot(b.x - x, b.y - y) < b.r * 0.75 && Math.hypot(b.x - p[0], b.y - p[1]) > b.r + 0.6)
          return { ziel, ende: { art: ART[b.art] ? b.art : 'gehoelz', d: t } };
      for (const N of W.neigh || []) if (drin(N, x, y)) return { ziel, ende: { art: 'hof', d: t } };
    }
    return { ziel, ende: { art: 'weite', d: WEIT } };
  }
  const wert = z => (z ? ART[z.art][0] * (z.art === 'weite' ? 1 : 1 - 0.012 * z.d) : 0);
  // how much it catches the eye, liked or not: a wall right ahead is what one sees, however wide the view beside it
  const auge = z => (z.art === 'haus' ? 4.5 * (1 - 0.02 * z.d) : z.art === 'hof' ? 3 : z.art === 'weite' ? 1 : wert(z));
  function sieh(p, a, W) {
    const S = STRAHL.map(([da, g]) => Object.assign(strahl(p, a + da, W), { g })),
      summe = S.reduce((s, q) => s + q.g, 0),
      je = new Map();
    let hof = 0,
      note = 0;
    for (const q of S) {
      const z = wert(q.ziel) >= wert(q.ende) ? q.ziel || q.ende : q.ende;
      if (q.ende.art === 'hof') hof += q.g / summe;
      note += (q.g * (wert(z) - (q.ende.art === 'hof' ? 1.2 : 0))) / summe;
      const k = z.art === 'haus' ? 'haus:' + z.key : z.art,
        e = je.get(k) || { art: z.art, key: z.key, d: z.d, w: 0 };
      e.w += q.g * q.g * (q.g === 1 ? 1.6 : 1) * (0.3 + auge(z)); // (what lies straight ahead counts most)
      e.d = Math.min(e.d, z.d);
      je.set(k, e);
    }
    const ziel = [...je.values()].sort((x, y) => y.w - x.w)[0] || null;
    return { hof, note, ziel };
  }
  function rat(p, a, W) {
    const hier = sieh(p, a, W);
    let besser = null;
    for (let da = 15; da < 360; da += 15) {
      const s = sieh(p, a + da, W);
      if (!s.ziel || s.hof > 0.2 || ART[s.ziel.art][0] < 2) continue;
      // (turned less is better, all else alike)
      const w = s.note - 0.003 * Math.min(da, 360 - da);
      if (!besser || w > besser.w) besser = { a: (a + da + 360) % 360, sieh: s, w };
    }
    if (
      besser &&
      (besser.w < hier.note + (hier.hof >= 0.5 ? 0.6 : 1.6) ||
        (besser.sieh.ziel.art === hier.ziel.art && hier.hof < 0.5))
    )
      besser = null;
    return { hier, besser };
  }
  const wohin = z => (z.art === 'haus' ? HAUS[z.key] || ART.haus[1] : ART[z.art][1]),
    wer = z => ART[z.art][2];
  return { sieh, rat, wohin, wer, ART };
})();
