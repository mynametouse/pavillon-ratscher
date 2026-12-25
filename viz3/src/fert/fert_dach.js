// ===================== V42: a roof over what must not get wet (FDACH, pure) =====================
// Falko, 25.12.2026, 0:23: „Achte auch darauf, dass genug Platz sein muss, falls es mal regnet, um die Maschinen zu überdachen. Sie können auch im Freien stehen, aber dann kommt eben der
// Hinweis und die Option, sie zu überdachen.“ Given what needs a roof and what has one: as few plain rectangles as are cheapest – one large roof costs less than two small ones as long
// as there is not too much nothing under it –, no trunk under them, no post in a machine or on the way of the trolley.
//   FDACH.braucht(typ, o)           'muss' | 'soll' | 'egal': does a thing of the planner need a roof (FHALLE.ORT says it for the places of the film)
//   FDACH.decke(R, o)               R: [[x0, x1, y0, y1] …] in one frame. o: { baum: [[x, y] …], moebel, weg: [[[x, y] …] …], da: roofs there are, alles: true – what lies between counts
//                                   as well }        → [{ x, y, w, d, q: 0 | 1 turned by a quarter, r: [x0, x1, y0, y1] }]
//   FDACH.unter(r, D)               how much of the rectangle r lies under the roofs D ([x0, x1, y0, y1] …), 0 … 1
//   FDACH.pfosten(w, d)             where the posts of a roof stand (the type `werkschuppen`, gbau/gb_mehr_werkbau.js)
//   FDACH.eur(w, d)                 → [€ one pays who builds it oneself, plain, but strong enough for the snow; € as the planner reckons the roof it sets]        .plane(w, d) a tent for goods
import { FHALLE } from './fert_halle.js';
import { FPLATZ } from './fert_platz.js';
export const FDACH = (() => {
  const { min, max, ceil, floor, round } = Math;
  const LANG = 12, // the longest roof of the planner, and the deepest
    TIEF = 5.5,
    KURZ = 2.5, // the smallest
    FLACH = 2,
    KNAPP = 0.35, // so much may stick out under the eaves
    STAMM = 0.4; // so far from the middle of a trunk
  // ---------------------------------------------------------------- what needs one ----------------------------------------------------------------
  // the places of the film by the things that stand for them; machines the film has not: with a motor under a roof, a rack for boards, too
  const NACH = new Map();
  for (const [key, E] of Object.entries(FPLATZ.DING)) {
    const s = key.split(/[/:]/),
      id = FHALLE.ORT[s[0]]
        ? s[0]
        : Object.keys(FHALLE.ORT).find(k => FHALLE.ORT[k].szenen[key] || FHALLE.ORT[k].szenen[s[0]]);
    if (!id) continue;
    for (const e of E) {
      const v = FHALLE.ORT[id].dach,
        w = NACH.get(e.typ);
      // (a thing that stands for two places: the stricter one)
      if (!w || (w !== 'muss' && v === 'muss') || (w === 'egal' && v === 'soll')) NACH.set(e.typ, v);
    }
  }
  for (const [typ, v] of [['fert-rollwagen', 'soll'], ['fert-hubtisch', 'soll'], ['fert-wagen', 'soll'], ['fert-raeucherkiste', 'egal'], ['fert-aggregat', 'egal'], ['ws-blockbandsaege', 'soll'], ['ws-rohr', 'egal']]) NACH.set(typ, v); // prettier-ignore
  const braucht = typ => NACH.get(typ) || (/^(ws|fert)-/.test(typ) && typ !== 'fert-zelt' ? 'muss' : 'egal');
  // ---------------------------------------------------------------- money ----------------------------------------------------------------
  // Guide prices of hardware stores in Germany, December 2026: structural timber (KVH), trapezoidal sheet straight on battens. The deeper the roof, the thicker its rafters: the snow of the
  // place lies on them. Beside it what the planner's own list says for the roof it sets (`werkschuppen`, solid, on gravel) – a line through its sums, the unit test keeps them together
  const P = {
    pfosten: 2.3 * 14 + 14, // 12 × 12 with its foot in the ground
    balken: d => (d <= 3 ? 12.5 : 17.5), // € a metre, on the posts in front and behind
    sparren: d => (d <= 2.6 ? 6.8 : d <= 3.6 ? 12.5 : d <= 4.6 ? 15 : 17), // 6 × 12 … 8 × 20
    latte: 1.3,
    blech: 11, // € a m²
    klein: w => 70 + 2 * w, // screws, braces, angles, a gutter
  };
  const eur = (w, d) => {
    const n = ceil((w - 0.12) / 3.2 - 1e-6) + 1,
      s = floor(w / 0.9) + 2;
    return [
      2 * n * P.pfosten +
        2 * w * P.balken(d) +
        s * (d + 0.5) * P.sparren(d) +
        (ceil(d / 0.7) + 1) * w * P.latte +
        (w + 0.4) * (d + 0.5) * P.blech +
        P.klein(w),
      100 + 100 * w + 72 * w * d,
    ].map(v => round(v / 10) * 10);
  };
  const plane = (w, d) => [round((w * d * 19) / 10) * 10, round((w * d * 27) / 10) * 10];
  const preis = r => eur(max(r[1] - r[0], r[3] - r[2]), min(r[1] - r[0], r[3] - r[2]))[0];
  // ---------------------------------------------------------------- rectangles ----------------------------------------------------------------
  const huelle = (a, b) => [min(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), max(a[3], b[3])],
    m2 = r => max(0, r[1] - r[0]) * max(0, r[3] - r[2]),
    schnitt = (a, b) => [max(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), min(a[3], b[3])],
    passt = r => {
      const a = r[1] - r[0],
        b = r[3] - r[2];
      return max(a, b) <= LANG + KNAPP && min(a, b) <= TIEF + KNAPP;
    };
  // the largest rectangle that is left of r where g lies on it
  const ohne = (r, g) => {
    const s = schnitt(r, g);
    if (!(s[1] - s[0] > 0.02 && s[3] - s[2] > 0.02)) return r;
    const W = [[g[1], r[1], r[2], r[3]], [r[0], g[0], r[2], r[3]], [r[0], r[1], g[3], r[3]], [r[0], r[1], r[2], g[2]]]; // prettier-ignore
    return W.reduce((a, b) => (m2(b) > m2(a) ? b : a));
  };
  // (strips of 10 cm: roofs may overlap)
  function unter(r, D) {
    const nx = max(1, ceil((r[1] - r[0]) / 0.1)),
      ny = max(1, ceil((r[3] - r[2]) / 0.1));
    let n = 0;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const x = r[0] + ((r[1] - r[0]) * (i + 0.5)) / nx,
          y = r[2] + ((r[3] - r[2]) * (j + 0.5)) / ny;
        if (D.some(q => x > q[0] && x < q[1] && y > q[2] && y < q[3])) n++;
      }
    return n / (nx * ny);
  }
  const pfosten = (w, d) => {
    const n = max(1, ceil((w - 0.12) / 3.2 - 1e-6)),
      L = [];
    for (let i = 0; i <= n; i++)
      for (const s of [-1, 1]) L.push([-w / 2 + 0.06 + ((w - 0.12) * i) / n, s * (d / 2 - 0.06)]);
    return L;
  };
  // how badly its posts stand: in a machine, on the way of the trolley
  function stoesst(r, moebel, weg) {
    const a = r[1] - r[0],
      b = r[3] - r[2],
      q = b > a ? 1 : 0,
      [mx, my] = [(r[0] + r[1]) / 2, (r[2] + r[3]) / 2];
    let n = 0;
    for (const [u, v] of pfosten(max(a, b), min(a, b))) {
      const [x, y] = q ? [mx + v, my - u] : [mx + u, my + v];
      for (const m of moebel) if (x > m[0] - 0.1 && x < m[1] + 0.1 && y > m[2] - 0.1 && y < m[3] + 0.1) n += 4;
      for (const W of weg)
        for (let i = 1; i < W.length; i++)
          if (FPLATZ.abstand([[x, y], [x + 0.01, y], [x, y + 0.01]], [W[i - 1], W[i], [W[i][0] + 1e-3, W[i][1] + 1e-3]]) < 0.42) { n += 1; break; } // prettier-ignore
    }
    return n;
  }
  function decke(R, { baum = [], moebel = [], weg = [], da = [], alles = false, satt = 1 } = {}) {
    const stamm = r => baum.some(p => p[0] > r[0] - STAMM && p[0] < r[1] + STAMM && p[1] > r[2] - STAMM && p[1] < r[3] + STAMM), // prettier-ignore
      frei = r => da.every(q => m2(schnitt(r, q)) < 0.05),
      gut = r => passt(r) && !stamm(r) && frei(r);
    // what is longer or deeper than a roof of the planner is divided; what stands at a trunk gives way a little
    let L = R.map(r => r.slice(0, 4)).flatMap(r => {
      const a = r[1] - r[0],
        b = r[3] - r[2],
        nx = ceil(a / (b > a ? TIEF : LANG) - 1e-6),
        ny = ceil(b / (b > a ? LANG : TIEF) - 1e-6);
      return Array.from({ length: nx * ny }, (_, i) => [r[0] + (a * (i % nx)) / nx, r[0] + (a * ((i % nx) + 1)) / nx, r[2] + (b * floor(i / nx)) / ny, r[2] + (b * (floor(i / nx) + 1)) / ny]); // prettier-ignore
    });
    const weiche = r => {
      for (const q of da) r = ohne(r, q);
      for (const p of baum) {
        if (!stammIn(r, p)) continue;
        const W = [[p[0] + STAMM, r[1], r[2], r[3]], [r[0], p[0] - STAMM, r[2], r[3]], [r[0], r[1], p[1] + STAMM, r[3]], [r[0], r[1], r[2], p[1] - STAMM]]; // prettier-ignore
        r = W.reduce((a, b) => (m2(b) > m2(a) ? b : a));
      }
      return r;
    };
    const stammIn = (r, p) => p[0] > r[0] - STAMM && p[0] < r[1] + STAMM && p[1] > r[2] - STAMM && p[1] < r[3] + STAMM;
    L = L.map(weiche).filter(r => m2(r) > 0.3);
    // two become one as long as that is cheaper (all of it: as long as it goes)
    for (;;) {
      let best = null;
      for (let i = 0; i < L.length; i++)
        for (let j = i + 1; j < L.length; j++) {
          const h = huelle(L[i], L[j]);
          if (!gut(h)) continue;
          const leer = m2(h) - m2(L[i]) - m2(L[j]) + m2(schnitt(L[i], L[j])),
            wert = alles ? -leer + 100 : satt * (preis(L[i]) + preis(L[j])) - preis(h);
          if (wert > 0 && (!best || wert > best.wert)) best = { i, j, h, wert };
        }
      if (!best) break;
      L = L.filter((_, k) => k !== best.i && k !== best.j);
      // (what lies under the new one is done)
      L = L.filter(r => m2(schnitt(r, best.h)) < 0.98 * m2(r));
      L.push(best.h);
    }
    L.sort((a, b) => m2(b) - m2(a));
    // of two that still overlap the smaller one keeps what the larger leaves over; a strip too narrow for a roof is let go
    const D = [];
    for (let r of L) {
      for (const g of D) r = ohne(r, g);
      if (r[1] - r[0] < 0.7 || r[3] - r[2] < 0.7) continue;
      D.push(r);
    }
    // what the others cover well enough needs none of its own
    for (const r of D.slice().reverse()) {
      const rest = D.filter(q => q !== r);
      if (rest.length && R.every(q => unter(q, rest) > 0.62 || unter(q, [r]) < 0.05)) D.splice(D.indexOf(r), 1);
    }
    const F = [];
    D.forEach((r, i) => {
      const n = stelle(r, { gut, moebel, weg, D: [...F, ...D.slice(i + 1)] });
      if (n) F.push(n);
    });
    return F.map(r => {
      const a = r[1] - r[0],
        b = r[3] - r[2],
        q = b > a ? 1 : 0;
      return { x: (r[0] + r[1]) / 2, y: (r[2] + r[3]) / 2, w: round(max(a, b) * 100) / 100, d: round(min(a, b) * 100) / 100, q, r }; // prettier-ignore
    });
  }
  // a hand's breadth longer here, deeper there, until its posts stand in nobody's way; at least as large as the smallest the planner has, no larger than its largest
  function stelle(r, { gut, moebel, weg, D }) {
    const quer = r[3] - r[2] > r[1] - r[0],
      klein = quer ? [FLACH, KURZ] : [KURZ, FLACH],
      gross = quer ? [TIEF, LANG] : [LANG, TIEF];
    r = r.slice();
    for (const i of [0, 1]) {
      const zu = r[2 * i + 1] - r[2 * i] - gross[i];
      if (zu > 0) ((r[2 * i] += zu / 2), (r[2 * i + 1] -= zu / 2));
    }
    const fehlt = [0, 1].map(i => max(0, klein[i] - r[2 * i + 1] + r[2 * i])),
      frei = [0, 1].map(i => gross[i] - r[2 * i + 1] + r[2 * i]),
      S = [0, 0.15, 0.3, 0.45, 0.6],
      andere = D;
    let best = null;
    for (const l of fehlt[0] ? [0, 0.5, 1] : [0])
      for (const t of fehlt[1] ? [0, 0.5, 1] : [0])
        for (const x0 of S)
          for (const x1 of S)
            for (const y of quer ? S : [0, 0.2, 0.4]) {
              if (x0 + x1 > max(frei[0], fehlt[0]) + 1e-6 || y > max(frei[1], fehlt[1]) + 1e-6) continue;
              const n = [r[0] - fehlt[0] * l - x0, r[1] + fehlt[0] * (1 - l) + x1, r[2] - fehlt[1] * t, r[3] + fehlt[1] * (1 - t) + y], // prettier-ignore
                mehr = (x0 + x1 + y) * 0.8;
              if ((best && mehr >= best.wert) || !gut(n) || andere.some(q => m2(schnitt(n, q)) > 0.05)) continue;
              const wert = stoesst(n, moebel, weg) * 2 + mehr;
              if (!best || wert < best.wert - 1e-9) best = { n, wert };
            }
    return best ? best.n : fehlt[0] || fehlt[1] ? null : r; // (no room for the smallest roof there is: none)
  }
  return { braucht, decke, unter, pfosten, eur, plane, LANG, TIEF, P };
})();
if (typeof window !== 'undefined') window.FDACH = FDACH;
