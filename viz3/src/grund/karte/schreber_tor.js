// ===================== planer, map: the gate of an allotment (SCHREBERTOR, pure) =====================
// No map knows where one comes in. It is the side along the colony's way, and that is the one beyond which there is no other garden: the small net (schreber_netz.js) says of every half metre
// how much it looks like the inside of a garden. Where a map knows the way as well, that counts just as much. On that side the gate is in the middle, or beside the hut if that stands there.
// Measured at 443 drawn gardens: at a way or at least at no neighbour’s, and clear of the corners, 99 % (the place nearest to the next known way: 79 %). docs/planer/schreber.md, „Das Tor“
//   SCHREBERTOR.rand(border, { innen, n, z, x0, y0 }) → its sides, [{ laenge, B: [[x, y, way out x, y, how much garden lies beyond: 0 … 1], each metre] }]; innen: the net's map, n × n cells of
//       z metres, x0, y0 its corner in the north west
//   SCHREBERTOR.finde(packet, sides) → [x, y] | null
//   SCHREBERTOR.trageEin(packet, sides | null) → the packet with `tor`, and a gate in the fence that runs there (grund_schema.js). One somebody has set in a fence stays: the very same packet
import { GBFORM } from '../../gbau/gb_form.js';
import { RINGSUM } from '../baeume/ringsum_rein.js';
export const SCHREBERTOR = (() => {
  const { abs, hypot, max, min, round, floor } = Math,
    HINAUS = [1, 1.5, 2, 2.5], // metres beyond the border where the net is asked
    WEG = 3.5, // m: so far beyond it the edge of the colony's way may be
    STRASSE = 5,
    ECKE = 1.5, // m: no gate nearer to a corner
    r2 = v => round(v * 100) / 100,
    mittel = L => L.reduce((s, v) => s + v, 0) / (L.length || 1);

  function rand(grenze, { innen, n, z, x0, y0 }) {
    const flaeche = grenze.reduce((s, a, i) => { const b = grenze[(i + 1) % grenze.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), // prettier-ignore
      dreh = flaeche > 0 ? 1 : -1,
      garten = (x, y) => {
        const i = floor((x - x0) / z),
          j = floor((y0 - y) / z);
        return i < 0 || j < 0 || i >= n || j >= n ? null : innen[j * n + i];
      };
    return RINGSUM.seiten(grenze).map(({ linie, laenge }) => {
      const B = [];
      for (let i = 1; i < linie.length; i++) {
        const [a, b] = [linie[i - 1], linie[i]],
          l = hypot(b[0] - a[0], b[1] - a[1]),
          k = max(1, round(l)),
          u = [(dreh * (b[1] - a[1])) / (l || 1), (-dreh * (b[0] - a[0])) / (l || 1)];
        for (let j = 0; j < k; j++) {
          const p = [0, 1].map(c => a[c] + ((b[c] - a[c]) * (j + 0.5)) / k),
            g = HINAUS.map(w => garten(p[0] + u[0] * w, p[1] + u[1] * w)).filter(v => v !== null);
          B.push([...p, ...u, g.length ? mittel(g) : 1]);
        }
      }
      return { laenge, B };
    });
  }

  // metres from a place of the border straight out to the edge of the nearest of these ways
  function davor([x, y, ux, uy], W) {
    let best = Infinity;
    for (const w of W)
      for (let i = 1; i < w.linie.length; i++) {
        const [p, q] = [w.linie[i - 1], w.linie[i]],
          v = [q[0] - p[0], q[1] - p[1]],
          D = ux * v[1] - uy * v[0];
        if (abs(D) < 1e-6) continue;
        const s = ((p[0] - x) * v[1] - (p[1] - y) * v[0]) / D,
          t = ((p[0] - x) * uy - (p[1] - y) * ux) / D;
        if (t >= 0 && t <= 1 && s > -1.5) best = min(best, max(0, s - (w.breite || 2) / 2));
      }
    return best;
  }

  function finde({ bestand = [], umgebung: U }, seiten) {
    const wege = [...((U && U.wege) || []), ...bestand.filter(d => d.typ === 'weg')].filter(w => w.linie && !/gleis|treppe/.test(w.art || '')), // prettier-ignore
      klein = wege.filter(w => w.art !== 'strasse'),
      gross = wege.filter(w => w.art === 'strasse'),
      haeuser = [...bestand.filter(d => d.typ === 'haus'), ...((U && U.haeuser) || [])].filter(h => h.grundriss),
      // (a hut right behind it: nobody gets in there)
      zu = ([x, y, u, v]) => haeuser.some(h => [0.2, 0.9, 1.6, 2.3].some(t => [-0.5, 0.5].some(s => GBFORM.drin(h.grundriss, x - u * t - v * s, y - v * t + u * s)))), // prettier-ignore
      // (a trunk or a shrub where one would step in)
      pflanzen = bestand.filter(d => /^(baum|strauch)$/.test(d.typ) && Number.isFinite(d.x + d.y)),
      imWeg = ([x, y, u, v]) =>
        pflanzen.some(d => {
          const hinein = (x - d.x) * u + (y - d.y) * v;
          return hinein > -0.8 && hinein < 3 && abs((d.x - x) * v - (d.y - y) * u) < (d.typ === 'baum' ? 0.9 : (d.krone || 1) / 2 + 0.4); // prettier-ignore
        }),
      lang = max(...seiten.map(s => s.laenge));
    let best = null;
    for (const { laenge, B } of seiten) {
      if (laenge < 2.5) continue;
      const k = B.map(b => (davor(b, klein) < WEG ? 1 : 0)),
        // one side before the other: no garden beyond it, the colony's way, a street; gardens are long, and look at the way with their narrow side
        S = mittel(B.map(b => 1 - b[4])) + mittel(k) + 0.25 * mittel(B.map(b => (davor(b, gross) < STRASSE ? 1 : 0))) + 0.1 * (1 - laenge / lang); // prettier-ignore
      B.forEach((b, i) => {
        const t = (laenge * (i + 0.5)) / B.length;
        if (laenge > 4 && min(t, laenge - t) < ECKE) return;
        // … and on it one place before the other: rather in the middle
        const nah = [i - 1, i, i + 1].filter(j => B[j]),
          w = S + 0.1 * (mittel(nah.map(j => 1 - B[j][4])) + 0.5 * mittel(nah.map(j => k[j])) - abs(t / laenge - 0.5)) - (zu(b) ? 1.5 : 0) - (imWeg(b) ? 0.6 : 0); // prettier-ignore
        if (!best || w > best.w + 1e-9) best = { w, p: [r2(b[0]), r2(b[1])] };
      });
    }
    return best && best.p;
  }

  // how far along a line the place nearest to p is, and how far beside it
  function entlang(L, p) {
    let best = [Infinity, 0],
      s = 0;
    for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1e-9,
        t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (l * l))),
        d = hypot(a[0] + (b[0] - a[0]) * t - p[0], a[1] + (b[1] - a[1]) * t - p[1]);
      if (d < best[0]) best = [d, s + l * t];
      s += l;
    }
    return [...best, s];
  }
  function trageEin(paket, seiten) {
    const B = paket.bestand || [],
      gesetzt = d => d.typ === 'zaun' && Number.isFinite(d.tor);
    if (!seiten || !seiten.length || B.some(gesetzt)) return paket;
    const tor = finde(paket, seiten);
    if (!tor) return paket;
    return {
      ...paket,
      tor,
      bestand: B.map(d => {
        if (d.typ !== 'zaun' || !d.linie) return d;
        const [ab, s, l] = entlang(d.linie, tor);
        return ab < 0.8 && l > 2 ? { ...d, tor: r2(max(0.7, min(l - 0.7, s))) } : d;
      }),
    };
  }
  return { rand, finde, trageEin };
})();
