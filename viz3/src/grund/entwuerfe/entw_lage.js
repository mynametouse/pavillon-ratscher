// ===================== planer: a property as a garden reads it (ENTWLAGE, pure) =====================
// grund_ideen.js makes the generator's plot of a packet. What the generator never had to ask – its plot was always the same one – is said here, and goes with the plot:
//   ENTWLAGE.belag(p)   what has a hard surface today: [{ id, art: 'terrasse' | 'hof' | 'parkplatz' | 'weg', P }]
//   ENTWLAGE.wege(p)    the ways of today with their width: [{ id, L, b, belag }]
//   ENTWLAGE.linien(p)  its walls, hedges and fences: [{ id, typ, L, b: how thick, tor?: metres along the line to the middle of its gate }]
//   ENTWLAGE.boden(p)   the heights round the property where it is not level, else null: { x0, y0, schritt, nx, ny, z: [cm …] }
//   ENTWLAGE.rang(d)    which house is the house: 0 one lives in, 1 an arbour, 2 a garden house, 3 what else stands there
//   ENTWLAGE.sortiert(doors, p)   the doors in the order a garden asks for them: first the one through which one steps out into the garden
//   ENTWLAGE.recht(db, land)      the plant data with the distances to the border of that state (klima/recht.js) where they are stricter than the general ones
//   ENTWLAGE.bach(p)              (x, y) → metres to the bank of the nearest brook, ditch or river; a pond has no protected strip and no wet meadow round it
//   ENTWLAGE.hoehe(site)          (x, y) → metres, of boden (0 everywhere on level ground)      ENTWLAGE.hang(L, site)   how steep each cell of the generator's raster is
import { RECHT } from '../klima/recht.js';
import { GBFORM } from '../../gbau/gb_form.js';
export const ENTWLAGE = (() => {
  const HART = new Set(['terrasse', 'hof', 'parkplatz', 'stellplatz']),
    r2 = v => Math.round(v * 100) / 100,
    paar = q => [r2(q[0]), r2(q[1])];
  const belag = p => [
    ...p.bestand
      .filter(d => d.typ === 'flaeche' && HART.has(d.art))
      .map(d => ({ id: d.id, art: d.art, P: d.umriss.map(paar) })),
    ...p.bestand.filter(d => d.typ === 'weg' && d.umriss).map(d => ({ id: d.id, art: 'weg', P: d.umriss.map(paar) })),
  ];
  const linien = p =>
    p.bestand
      .filter(d => /^(mauer|hecke|zaun)$/.test(d.typ) && d.linie)
      .map(d => ({ id: d.id, typ: d.typ, L: d.linie.map(paar), b: d.breite || { mauer: 0.3, hecke: 0.8, zaun: 0.1 }[d.typ], ...(Number.isFinite(d.tor) ? { tor: d.tor } : null) })); // prettier-ignore
  const wege = p =>
    p.bestand
      .filter(d => d.typ === 'weg' && d.linie)
      .map(d => ({ id: d.id, L: d.linie.map(paar), b: d.breite || 1.2, belag: d.belag || '' }));
  // the ground inside the border: more than a hand's breadth from the lowest to the highest point within ten metres is a slope
  function boden(p) {
    const G = p.gelaende;
    if (!G || !G.z) return null;
    const K = GBFORM.kasten(p.grenze),
      schritt = Math.max(1, Math.ceil(Math.max(K[1] - K[0], K[3] - K[2]) / 110)),
      x0 = Math.floor(K[0]) - 2,
      y0 = Math.floor(K[2]) - 2,
      nx = Math.ceil((K[1] + 2 - x0) / schritt) + 1,
      ny = Math.ceil((K[3] + 2 - y0) / schritt) + 1,
      z = [];
    const hoch = (x, y) => {
      const u = Math.max(0, Math.min(G.nx - 1.001, (x - G.x0) / G.schritt)),
        v = Math.max(0, Math.min(G.ny - 1.001, (y - G.y0) / G.schritt)),
        i = u | 0,
        j = v | 0,
        a = u - i,
        b = v - j,
        q = (m, n) => G.z[Math.min(G.ny - 1, n) * G.nx + Math.min(G.nx - 1, m)] || 0;
      return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
    };
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) z.push(Math.round(hoch(x0 + i * schritt, y0 + j * schritt)));
    let steil = 0;
    for (let j = 0; j + 1 < ny; j++)
      for (let i = 0; i + 1 < nx; i++) {
        if (!GBFORM.drin(p.grenze, x0 + i * schritt, y0 + j * schritt)) continue;
        const a = z[j * nx + i];
        steil = Math.max(steil, Math.abs(z[j * nx + i + 1] - a), Math.abs(z[(j + 1) * nx + i] - a));
      }
    return steil / schritt > 2 ? { x0, y0, schritt, nx, ny, z } : null;
  }
  const hoehe = site => {
    const G = site && site.boden;
    if (!G) return () => 0;
    return (x, y) => {
      const u = Math.max(0, Math.min(G.nx - 1.001, (x - G.x0) / G.schritt)),
        v = Math.max(0, Math.min(G.ny - 1.001, (y - G.y0) / G.schritt)),
        i = u | 0,
        j = v | 0,
        a = u - i,
        b = v - j,
        k = j * G.nx + i;
      return (
        ((G.z[k] * (1 - a) + G.z[k + 1] * a) * (1 - b) + (G.z[k + G.nx] * (1 - a) + G.z[k + G.nx + 1] * a) * b) / 100
      );
    };
  };
  // how steep it is in each cell of the generator's raster (metres of height per metre)
  function hang(L, site) {
    const h = hoehe(site),
      H = new Float32Array(L.n);
    for (let k = 0; k < L.n; k++) {
      if (!L.inn[k]) continue;
      const x = L.cx(k),
        y = L.cy(k);
      H[k] = Math.hypot(h(x + 1, y) - h(x - 1, y), h(x, y + 1) - h(x, y - 1)) / 2;
    }
    return H;
  }
  // (a museum, an inn or a school is the house of its plot as well as a home is; sheds, barns and halls never are)
  const RANG = { laube: 1, huette: 1, gartenhaus: 2 },
    NEBEN = /^(garage|carport|parkhaus|ueberdachung|schuppen|scheune|stall|halle|sporthalle|tribuene|gewaechshaus|technik|silo|schornstein|tankstelle|werkstatt)$/, // prettier-ignore
    rang = d => {
      const f = String(d.funktion || 'haus').toLowerCase();
      return RANG[f] ?? (NEBEN.test(f) ? 3 : 0);
    };
  // how a door leads into the garden: a terrace before it says so, then a glass door, then a door with much garden before it; a garage's gate last
  function sortiert(doors, p) {
    const T = belag(p).filter(b => b.art === 'terrasse'),
      von = new Map(p.bestand.map(d => [d.id, d])),
      // (of a house on the border only what stands on this side counts)
      gross = d => {
        const P = d.grundriss,
          k = GBFORM.kasten(P);
        let n = 0,
          drin = 0;
        for (let i = 0.5; i < 12; i++)
          for (let j = 0.5; j < 12; j++) {
            const q = [k[0] + ((k[1] - k[0]) * i) / 12, k[2] + ((k[3] - k[2]) * j) / 12];
            if (!GBFORM.drin(P, ...q)) continue;
            n++;
            if (GBFORM.drin(p.grenze, ...q)) drin++;
          }
        return Math.abs(GBFORM.inhalt(P)) * (n ? drin / n : 0);
      },
      GROSS = new Map(p.bestand.filter(d => d.typ === 'haus').map(d => [d.id, gross(d)])),
      // the biggest of each rank: another one has to be about as big, or have the better door, to be the house
      groesstes = r => Math.max(1, ...p.bestand.filter(d => d.typ === 'haus' && rang(d) === r).map(d => GROSS.get(d.id))), // prettier-ignore
      W = p.bestand.filter(d => d.typ === 'haus').map(d => d.grundriss);
    const weit = d => {
      const u = [(d.ax - d.x) / 1.3, (d.ay - d.y) / 1.3];
      let t = 0.6;
      for (; t < 30; t += 0.6) {
        const q = [d.x + u[0] * t, d.y + u[1] * t];
        if (!GBFORM.drin(p.grenze, ...q) || W.some(P => GBFORM.drin(P, ...q))) break;
      }
      return t;
    };
    const wert = d => {
      const h = von.get(d.key),
        t = Math.min(99, ...T.map(b => (GBFORM.drin(b.P, d.ax, d.ay) ? 0 : -GBFORM.abstand(b.P, d.ax, d.ay))));
      return (
        1000 * (h ? rang(h) : 9) -
        (h ? 600 * Math.min(1, GROSS.get(h.id) / groesstes(rang(h))) : 0) +
        (d.art === 'tor' ? 500 : d.art === 'bretter' ? 60 : 0) -
        (t < 1.5 ? 200 : 0) -
        (d.art === 'terrasse' ? 100 : 0) -
        2 * weit(d)
      );
    };
    return doors
      .map((d, i) => ({ d, i, w: wert(d) }))
      .sort((a, b) => a.w - b.w || a.i - b.i)
      .map(q => q.d);
  }
  // the plant data with the distances to the border that the law of the plot's own state asks for; where the general rule is stricter it stays, so no adviser has anything against it
  const RECHTE = new WeakMap(),
    HOCH = { 'baum-sehr-stark': 20, 'baum-stark': 14, 'baum-uebrige': 8, 'walnuss-saemling': 14, 'obst-stark': 7, 'obst-schwach': 4.5, 'strauch-stark': 4, 'strauch-uebrige': 2 }; // prettier-ignore
  function recht(db, land) {
    if (!db || !db.legal || !land) return db;
    let M = RECHTE.get(db);
    if (!M) RECHTE.set(db, (M = new Map()));
    if (!M.has(land)) {
      const legal = new Map();
      for (const [id, g] of db.legal) {
        const a = RECHT.abstand(land, id, { hoehe: HOCH[id] || 2 });
        legal.set(id, a && a.m > (g.abstand_m || 0) ? { ...g, abstand_m: a.m, paragraf: a.paragraf } : g);
      }
      M.set(land, { ...db, legal });
    }
    return M.get(land);
  }
  function bach(p) {
    const W = [...p.bestand.filter(d => d.typ === 'wasser'), ...((p.umgebung || {}).wasser || [])],
      L = W.filter(w => w.linie).map(w => ({ L: w.linie, b: (w.breite || 1) / 2 })),
      U = W.filter(w => w.umriss && /^(bach|graben|fluss|kanal)$/.test(w.art || '')).map(w => w.umriss);
    return (x, y) => {
      let d = 1e5;
      for (const q of L)
        for (let i = 1; i < q.L.length; i++) {
          const a = q.L[i - 1],
            ux = q.L[i][0] - a[0],
            uy = q.L[i][1] - a[1],
            t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1)));
          d = Math.min(d, Math.max(0, Math.hypot(x - a[0] - t * ux, y - a[1] - t * uy) - q.b));
        }
      for (const P of U) d = Math.min(d, Math.max(0, -GBFORM.abstand(P, x, y)));
      return d;
    };
  }
  return { belag, wege, linien, boden, hoehe, hang, rang, sortiert, recht, bach };
})();
