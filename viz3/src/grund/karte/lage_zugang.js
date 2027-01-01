// ===================== planer: how one gets into the garden with a machine (LAGEZUGANG, pure) =====================
// The first question of everybody who is to build something in a garden: how wide is the way in? A garden that only a wheelbarrow reaches is dug by hand, and that is
// what it costs. Measured on the plan: of all ways from the street into the garden the one whose narrowest place is the widest, past houses, walls, hedges and trunks.
//   LAGEZUGANG.weg(paket, [x, y] a step before the garden door | null) → { m: metres at the narrowest place, a: [x, y], b: [x, y] its two sides, von: the street it comes from } |
//                              { m: 0 } no way round the house | null: nobody knows where a street is
//   LAGEZUGANG.strassen(paket) → [{ L, b, d }] what one can drive on beside the property, the nearest first (d: metres from its edge to the border)
import { GBFORM } from '../../gbau/gb_form.js';
import { drehsinn, naechste } from '../grund_ort.js';
export const LAGEZUGANG = (() => {
  const { abs, ceil, cos, floor, hypot, max, min, sin, sqrt, PI, SQRT2 } = Math,
    FAHR = 2.3, // metres: narrower ways are paths
    NAH = 10; // … farther from the border than that a street is not the one before the gate
  function strassen(p) {
    const G = p.grenze;
    return ((p.umgebung || {}).wege || [])
      .filter(w => (w.linie || w.umriss) && (w.breite || (w.umriss ? 3 : 0)) >= FAHR)
      .map(w => {
        const L = w.linie || w.umriss,
          b = w.linie ? w.breite / 2 : 0;
        let d = 1e9;
        G.forEach((a, i) => {
          const c = G[(i + 1) % G.length],
            n = max(1, ceil(hypot(c[0] - a[0], c[1] - a[1])));
          for (let k = 0; k < n; k++) d = min(d, naechste([a[0] + ((c[0] - a[0]) * k) / n, a[1] + ((c[1] - a[1]) * k) / n], L, !w.linie).d - b); // prettier-ignore
        });
        return { L, b, zu: !w.linie, d: max(0, d), name: w.name || '' };
      })
      .filter(w => w.d < NAH)
      .sort((a, b) => a.d - b.d);
  }
  function weg(p, tuer) {
    const G = p.grenze,
      W = strassen(p);
    if (!W.length) return null;
    const K = GBFORM.kasten(G),
      q = max(0.15, min(0.5, sqrt(GBFORM.inhalt(G)) / 150)),
      s = drehsinn(G),
      B = p.bestand || [];
    // the border in pieces of half a metre: open where a street runs along it
    const rand = [],
      offen = [];
    G.forEach((a, i) => {
      const b = G[(i + 1) % G.length],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        n = max(1, ceil(l / 0.5)),
        aus = [((b[1] - a[1]) / l) * s, (-(b[0] - a[0]) / l) * s];
      for (let k = 0; k < n; k++) {
        const [u, v] = [k / n, (k + 1) / n].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]),
          m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2],
          auf = W.some(w => {
            const f = naechste(m, w.L, w.zu),
              r = [f.q[0] - m[0], f.q[1] - m[1]];
            return f.d - w.b < w.d + 1.5 && (f.d < 0.5 || (r[0] * aus[0] + r[1] * aus[1]) / f.d > 0.5);
          });
        (auf ? offen : rand).push([u, v]);
      }
    });
    if (!offen.length) return null;
    // what stands in the way: [[from, to, half its thickness] …]; what runs along the border has a gate somewhere
    const wand = [],
      fest = [];
    for (const d of B) {
      if (d.typ === 'haus' || (d.typ === 'wasser' && d.umriss)) fest.push(d.grundriss || d.umriss);
      if ((d.typ === 'mauer' || d.typ === 'hecke') && d.linie)
        for (let i = 1; i < d.linie.length; i++) {
          const [a, b] = [d.linie[i - 1], d.linie[i]],
            n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1])));
          for (let k = 0; k < n; k++) {
            const [u, v] = [k / n, (k + 1) / n].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
            if (GBFORM.abstand(G, (u[0] + v[0]) / 2, (u[1] + v[1]) / 2) > 1.2) wand.push([u, v, (d.breite || 0.3) / 2]);
          }
        }
      if (d.typ === 'baum' && GBFORM.abstand(G, d.x, d.y) > 0.6) wand.push([[d.x, d.y], [d.x, d.y], 0.25]);
    }
    const kanten = [...rand.map(k => [...k, 0]), ...fest.flatMap(P => P.map((a, i) => [a, P[(i + 1) % P.length], 0])), ...wand], // prettier-ignore
      lot = (x, y, [a, b, r]) => {
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]],
          t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        return hypot(a[0] + dx * t - x, a[1] + dy * t - y) - r;
      },
      nx = ceil((K[1] - K[0]) / q),
      ny = ceil((K[3] - K[2]) / q),
      raum = new Float32Array(nx * ny).fill(-1), // how far it is to the nearest thing in the way
      ort = k => [K[0] + ((k % nx) + 0.5) * q, K[2] + (floor(k / nx) + 0.5) * q],
      tor = [];
    // (eight by eight cells at a time: what is farther from their middle than the nearest thing and twice the way to their corner is the nearest to none of them)
    const ACHT = 8,
      ecke = (ACHT * q) / SQRT2 + 1e-6,
      tore = offen.map(e => [...e, 0]);
    for (let v = 0; v < ny; v += ACHT)
      for (let u = 0; u < nx; u += ACHT) {
        const [mx, my] = [K[0] + (u + ACHT / 2) * q, K[2] + (v + ACHT / 2) * q],
          D = kanten.map(e => lot(mx, my, e)),
          bis = D.reduce((m, d) => min(m, d), 1e9) + 2 * ecke,
          nahe = kanten.filter((e, i) => D[i] <= bis),
          auf = tore.filter(e => lot(mx, my, e) < 1.2 * q + ecke);
        for (let j = v; j < min(ny, v + ACHT); j++)
          for (let i = u; i < min(nx, u + ACHT); i++) {
            const k = j * nx + i,
              [x, y] = ort(k);
            if (!GBFORM.drin(G, x, y) || fest.some(P => GBFORM.drin(P, x, y))) continue;
            raum[k] = nahe.reduce((m, e) => min(m, lot(x, y, e)), 1e9);
            if (raum[k] > 0 && auf.some(e => lot(x, y, e) < 1.2 * q)) tor.push(k);
          }
      }
    if (!tor.length) return null;
    // where to: the ground before the garden door, else the widest place there is
    let ziel = -1;
    for (let k = 0; k < nx * ny; k++) {
      if (raum[k] <= 0) continue;
      const w = f => (tuer ? (hypot(ort(f)[0] - tuer[0], ort(f)[1] - tuer[1]) < 4.5 ? raum[f] : -1) : raum[f]);
      if (w(k) > 0 && (ziel < 0 || w(k) > w(ziel))) ziel = k;
    }
    if (ziel < 0) return null;
    // the cells from the widest to the narrowest, until gate and garden hang together
    const teil = new Int32Array(nx * ny).fill(-1),
      wurzel = k => {
        while (teil[k] !== k) k = teil[k] = teil[teil[k]];
        return k;
      },
      T = new Uint8Array(nx * ny);
    for (const k of tor) T[k] = 1;
    const O = [];
    for (let k = 0; k < nx * ny; k++) if (raum[k] > 0) O.push(k);
    O.sort((a, b) => raum[b] - raum[a]);
    let eng = -1;
    for (const k of O) {
      teil[k] = k;
      const x = k % nx;
      for (const [d, da] of [[-1, x > 0], [1, x + 1 < nx], [-nx, k >= nx], [nx, k + nx < nx * ny], [-nx - 1, x > 0 && k >= nx], [nx + 1, x + 1 < nx && k + nx < nx * ny], [-nx + 1, x + 1 < nx && k >= nx], [nx - 1, x > 0 && k + nx < nx * ny]]) {
        if (!da || teil[k + d] < 0) continue;
        const [a, b] = [wurzel(k), wurzel(k + d)];
        if (a !== b) ((teil[b] = a), (T[a] |= T[b]));
      } // prettier-ignore
      if (teil[ziel] >= 0 && T[wurzel(ziel)]) {
        eng = k;
        break;
      }
    }
    if (eng < 0 || raum[eng] < 0.3) return { m: 0 };
    // how wide it is there: the shortest line through it from one side to the other
    let best = null;
    const [cx, cy] = ort(eng),
      strahl = (x, y, dx, dy) => {
        let t = 1e9;
        for (const [a, b, r] of kanten) {
          // (its two long sides, or the circle of a trunk)
          const l = hypot(b[0] - a[0], b[1] - a[1]),
            n = l > 1e-6 ? [(-(b[1] - a[1]) / l) * r, ((b[0] - a[0]) / l) * r] : [-dy * r, dx * r];
          for (const [u, v] of r ? [[[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]]], [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]]], [[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]]], [[b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]]]] : [[a, b]]) {
            const [ex, ey] = [v[0] - u[0], v[1] - u[1]],
              D = dx * ey - dy * ex;
            if (abs(D) < 1e-12) continue;
            const s = ((u[0] - x) * ey - (u[1] - y) * ex) / D,
              w = ((u[0] - x) * dy - (u[1] - y) * dx) / D;
            if (s > 0 && w >= -1e-9 && w <= 1 + 1e-9) t = min(t, s);
          }
        } // prettier-ignore
        return t;
      };
    for (let g = 0; g < 180; g++) {
      const [dx, dy] = [cos((g * PI) / 180), sin((g * PI) / 180)],
        [t, u] = [strahl(cx, cy, dx, dy), strahl(cx, cy, -dx, -dy)];
      if (t + u < 200 && (!best || t + u < best.m)) best = { m: t + u, a: [cx + dx * t, cy + dy * t], b: [cx - dx * u, cy - dy * u] }; // prettier-ignore
    }
    return best ? { ...best, von: W[0].name } : null;
  }
  return { weg, strassen };
})();
