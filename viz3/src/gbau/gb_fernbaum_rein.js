// ===================== v27-ferne: the trees round the garden and today's shrubs put right – format, sizes, what a ray meets; pure (GBFERNREIN) =====================
// Falko, 23.12.2026: „ich möchte auch bestehende Bäume, wenn ich sie sehe, umsetzen können. Auch auf den Nachbargrundstücken.“
// Three kinds of trees of today share one row of numbers, so that every place that knows a tree by its number (GBBEST.baum(idx), GG.waehle('baum', idx),
// the key 'b:' + idx) takes each of them:
//   0 … 999 999          the site's own list and those added to it (gbau/gb_bestand.js)
//   1 000 000 + i        a measured tree of the surroundings (world/ratscher.js treeRecs[i])
//   2 000 000 + i        a shrub of today (garden/trees.js STRAUCHREG[i]: the hedge along the border, the bushes on the brook's banks)
//   3 000 000 + n        a shrub the map's growth has strewn (bewuchs/bw_strauch.js), the n-th one somebody asked for: it can only be taken out
// Kept in the plan of the site beside the trees of the garden (site.heute.baum, gbau/gb_bestand_rein.js):
//   ['fern',    x0, y0, dx, dy, h, r, weg]     the measured tree at (x0, y0) stands dx east and dy north of there, is h m high with a crown of r m radius
//   ['strauch', x0, y0, dx, dy, h, r, weg]     (0: as measured), and does not stand in reality (weg: 1)
//   ['wild',    x0, y0, 0, 0, h, r, 1]         the strewn shrub at (x0, y0), h m high, does not stand there
// It is named by its measured place, not by its number: the surroundings may be cut anew. An older version of the page passes such entries over.
//   GBFERNREIN.art(idx)                 'fern' | 'strauch' | 'wild' | ''
//   GBFERNREIN.lies(L)                  a stored list → [{ t, x0, y0, dx, dy, h, r, weg }], every value checked, each tree once
//   GBFERNREIN.liste(E)                 … and back, in a fixed order; what changes nothing is left out
//   GBFERNREIN.hoehe(t, h)              a height in its limits            .hoeheSchritt(t, h, ±1)
//   GBFERNREIN.band(t, h, q)            { h: [least, most], r: [least, widest crown radius at the height h] } for the shape q = radius / height
//   GBFERNREIN.krone(t, r, h, q)        a crown radius in that band       .kroneSchritt(t, r, ±1, h, q)
//   GBFERNREIN.strahl(o, d, b)          how far along a ray (site metres, z up; d of any length) it meets the tree b = { x, y, z, h, r, con, strauch } – or -1
//   GBFERNREIN.innen(P, x, y, rand)     inside a polygon or at most rand metres outside it
export const GBFERNREIN = (() => {
  const FERN = 1000000,
    STRAUCH = 2000000,
    WILD = 3000000,
    ARTEN = ['fern', 'strauch', 'wild'],
    WEIT = 80, // put right by this many metres at most
    FERNE = 5000, // the measured surroundings lie within this square
    MAX = 2000, // so many entries of a stored list count
    SCHMAL = 0.75,
    BREIT = 1.3,
    H = { fern: [1.5, 45], strauch: [0.5, 8], wild: [0.2, 12] };
  const r2 = v => Math.round(v * 100) / 100 || 0,
    klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  const art = idx =>
    !Number.isInteger(idx) || idx < FERN ? '' : idx < STRAUCH ? 'fern' : idx < WILD ? 'strauch' : 'wild';
  const name = e => e.t + ':' + e.x0 + ':' + e.y0;
  function lies(L) {
    const out = [],
      da = new Set();
    if (!Array.isArray(L)) return out;
    for (const q of L) {
      if (!Array.isArray(q) || !ARTEN.includes(q[0]) || q.length < 5) continue;
      if (out.length >= MAX) break;
      const [t, x0, y0, dx, dy, h = 0, r = 0, weg = 0] = q;
      if (![x0, y0, dx, dy, h, r].every(Number.isFinite) || h < 0 || r < 0 || (weg !== 0 && weg !== 1)) continue;
      if (Math.abs(x0) > FERNE || Math.abs(y0) > FERNE || Math.hypot(dx, dy) > WEIT + 0.01) continue;
      const e = {
        t,
        x0: r2(x0),
        y0: r2(y0),
        dx: r2(dx),
        dy: r2(dy),
        h: h ? hoehe(t, h) : 0,
        r: r ? r2(klemm(r, 0.2, 20)) : 0,
        weg: weg === 1,
      };
      if (t === 'wild') e.dx = e.dy = 0;
      if (leer(e) || da.has(name(e))) continue;
      da.add(name(e));
      out.push(e);
    }
    return out;
  }
  const leer = e => (e.t === 'wild' ? !e.weg : !e.dx && !e.dy && !e.h && !e.r && !e.weg);
  const liste = E =>
    [...E]
      .filter(e => !leer(e))
      .sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : a.x0 - b.x0 || a.y0 - b.y0))
      .map(e => [e.t, e.x0, e.y0, e.dx, e.dy, e.h, e.r, e.weg ? 1 : 0]);
  // ---------------- sizes ----------------
  const hoehe = (t, h) => r2(klemm(Number.isFinite(+h) && +h > 0 ? +h : H[t][0], ...H[t]));
  // half a metre at a time below six metres, a metre above; a shrub a quarter below two metres, half a metre above
  function hoeheSchritt(t, h, d) {
    const v = hoehe(t, h),
      [grenze, klein, gross] = t === 'fern' ? [6, 0.5, 1] : [2, 0.25, 0.5],
      s = d > 0 ? (v < grenze ? klein : gross) : v <= grenze ? klein : gross;
    return hoehe(t, Math.round((v + (d > 0 ? s : -s)) / klein) * klein);
  }
  const form = q => (q > 0 && Number.isFinite(q) ? q : 0.3);
  const band = (t, h, q) => {
    const m = hoehe(t, h) * form(q);
    return { h: H[t], r: [r2(m * SCHMAL), r2(m * BREIT)] };
  };
  const krone = (t, r, h, q) => {
    const [a, b] = band(t, h, q).r;
    return r2(klemm(Number.isFinite(+r) && +r > 0 ? +r : a, a, b));
  };
  const kroneSchritt = (t, r, d, h, q) =>
    krone(t, Math.round((krone(t, r, h, q) + (d > 0 ? 0.25 : -0.25)) * 4) / 4, h, q);
  // ---------------- a ray and a tree: its crown as an egg, its trunk as a thin one – no net is searched ----------------
  // (m: the middle's height, a: across, c: up)
  function ei(o, d, x, y, m, a, c) {
    const ox = (o[0] - x) / a,
      oy = (o[1] - y) / a,
      oz = (o[2] - m) / c,
      dx = d[0] / a,
      dy = d[1] / a,
      dz = d[2] / c,
      A = dx * dx + dy * dy + dz * dz,
      B = ox * dx + oy * dy + oz * dz,
      C = ox * ox + oy * oy + oz * oz - 1,
      D = B * B - A * C;
    if (!(A > 0) || D < 0) return -1;
    const w = Math.sqrt(D),
      t = (-B - w) / A;
    if (t >= 0) return t;
    // (from inside a crown – a camera among the leaves – only the trunk is met)
    return -1;
  }
  function strahl(o, d, b) {
    const { x, y, h, r } = b,
      z = b.z || 0;
    let t;
    if (b.strauch) return ei(o, d, x, y, z + h * 0.5, r * 0.92, h * 0.5);
    // a conifer's crown reaches further down and is narrower at the top
    t = b.con ? ei(o, d, x, y, z + h * 0.52, r * 0.82, h * 0.48) : ei(o, d, x, y, z + h * 0.61, r * 0.92, h * 0.39);
    const s = ei(o, d, x, y, z + h * 0.2, Math.max(0.3, 0.06 + h * 0.02), h * 0.22);
    return t < 0 ? s : s < 0 ? t : Math.min(t, s);
  }
  function innen(P, x, y, rand = 0) {
    let drin = false,
      d = Infinity;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, yi] = P[i],
        [xj, yj] = P[j],
        ex = xj - xi,
        ey = yj - yi,
        t = klemm(((x - xi) * ex + (y - yi) * ey) / (ex * ex + ey * ey || 1), 0, 1);
      if (yi > y !== yj > y && x < (ex * (y - yi)) / (ey || 1e-12) + xi) drin = !drin;
      d = Math.min(d, Math.hypot(x - xi - t * ex, y - yi - t * ey));
    }
    return drin || d <= rand;
  }
  return {
    FERN,
    STRAUCH,
    WILD,
    WEIT,
    art,
    name,
    lies,
    liste,
    leer,
    hoehe,
    hoeheSchritt,
    band,
    krone,
    kroneSchritt,
    strahl,
    innen,
    r2,
  };
})();
if (typeof window !== 'undefined') window.GBFERNREIN = GBFERNREIN;
