// ===================== natur-gaeste 2: where everything goes for the party (GBGAPLATZ, pure) =====================
// The host looks round the garden as it is and as it is planned: where do they sit, so where does the table with the food go, the grill, the four poles with the string of
// lights, a fire if there is none, a lawn for Wikingerschach (5 × 8 m, else a small one), a place to dance, level grass for the tents, a sheet for the film – and, if there is
// no toilet, which bush one would go behind. Everything on free ground, on no path, clear of the brook.
//   GBGAPLATZ.richte(W, fest, n, o) → { N: the grid with it all, P0: { m, tisch, grill, pfosten, feuer, tanz, spiel, foto, zelte, leinwand, busch, laternen, ballons } }
//     o: { klo: true } a hired toilet stands there for the party
//     W as for GBGANETZ.netz, further: achse (heading of the garden's own „up“), grill, feuer, kino: what the plan has already; klos: [{ name, x, y, yaw }]; betten: beds there are;
//       treff: [x, y] where one meets as long as there are no seats (the terrace); verbinde: true → parts of the garden no way leads to are opened (gb_gaeste_ort.js)
//       stuehle: so many chairs the household has to put out where seats are missing → P0.stuehle: [{ x, y, az }]; on a slope blankets (seats with decke: true)
//     P0.schief: [{ was, x, y, g }] what stands where the ground falls more than it should, P0.uneben: { was: [x, y] } what found room, but no ground level enough at all
import { GBGAFESTE } from './gb_gaeste_feste.js';
import { GBGANETZ as NZ } from './gb_gaeste_netz.js';
import { GBGAORT as ORT } from './gb_gaeste_ort.js';
export const GBGAPLATZ = (() => {
  const { RAD, azVon, nahe, platz, ecken, schliesse, sieht, pfad, marken } = NZ;
  const blickAz = yaw => (((yaw + 270) % 360) + 360) % 360; // somebody looking along yaw looks at a thing's front: the thing's az
  const kreis = (x, y, r) =>
    Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 0.7854) * r, y + Math.sin(i * 0.7854) * r]);
  // so much the ground may fall under what stands on it (m per m), the best first: a glass stays on a table to five per cent, one sleeps badly on more than eight. Further on it goes
  // with something under two of its legs (table, grill, bowl); a chair tips over from thirteen per cent, there one sits on blankets
  const EBEN = { stuehle: [0.07, 0.13], decken: [0.2, 0.36], tisch: [0.05, 0.09, 0.15, 0.3], grill: [0.06, 0.11, 0.18, 0.3], kessel: [0.06, 0.11, 0.18], feuer: [0.08, 0.14, 0.24, 0.3], tanz: [0.05, 0.09, 0.15], spiel: [0.07, 0.13, 0.21], foto: [0.16, 0.29, 0.48], zelt: [0.08, 0.14, 0.24], film: [0.12, 0.22, 0.36], klo: [0.05, 0.09, 0.15] }; // prettier-ignore
  // no seat, no terrace: the open, level place not far from the gate
  function wiese(N) {
    const e = N.W.zugang[N.W.zugang.length - 1];
    let best = null;
    for (let j = 4; j < N.ny - 4; j += 4)
      for (let i = 4; i < N.nx - 4; i += 4) {
        const c = j * N.nx + i;
        if (!N.gut[c] || N.aussen[c] || N.weg[c] >= 0) continue;
        const [x, y] = N.mitte(c),
          w = Math.min(N.frei[c], 6) - Math.hypot(x - e[0], y - e[1]) / 14 - (N.fall ? N.fall[c] * 0.3 : 0);
        if (!best || w > best.w) best = { w, q: [x, y] };
      }
    return best && best.q;
  }
  // the middle of the seats that lie together (what is planned counts more), else the first place on the way that is wide enough
  function mitte(N) {
    const W = N.W,
      S = N.sitze.filter(s => s.art === 'sitzen' && !s.innen);
    if (S.length) {
      let best = S[0],
        bn = -1;
      for (const s of S) {
        const L = S.filter(q => Math.hypot(q.x - s.x, q.y - s.y) < 6),
          n = L.length + L.filter(q => q.plan).length * 0.6;
        if (n > bn) {
          bn = n;
          best = s;
        }
      }
      const L = S.filter(q => Math.hypot(q.x - best.x, q.y - best.y) < 6);
      return [L.reduce((s, q) => s + q.x, 0) / L.length, L.reduce((s, q) => s + q.y, 0) / L.length];
    }
    if (W.treff && nahe(N, W.treff[0], W.treff[1], 4)) return W.treff.slice(0, 2);
    const F = W.verbinde && wiese(N);
    if (F) return F;
    const L = W.wege[0] ? W.wege[0].L : W.zugang;
    return L[Math.min(L.length - 1, Math.floor(L.length * 0.6))].slice(0, 2);
  }
  // behind which bush: near something that hides, out of sight of the party, not at the water, not at the gate
  function buesche(N, m) {
    const W = N.W,
      L = [];
    for (let j = 2; j < N.ny - 2; j += 2)
      for (let i = 2; i < N.nx - 2; i += 2) {
        const c = j * N.nx + i;
        if (!N.gut[c] || N.aussen[c] || N.weg[c] >= 0 || N.frei[c] > 0.8 || N.frei[c] < 0.24) continue;
        const [x, y] = N.mitte(c),
          d = Math.hypot(x - m[0], y - m[1]);
        if (d < 9 || d > 40) continue;
        if (NZ.zurLinie(W.zugang, x, y) < 5 || (W.bach && W.bach(x, y) < 5)) continue;
        L.push([d, x, y, c]);
      }
    L.sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const [d, x, y, c] of L) {
      if (out.length >= 3) break;
      if (out.some(q => Math.hypot(q.x - x, q.y - y) < 4) || sieht(N, m, [x, y])) continue;
      // he looks at what he stands behind
      let bx = 0,
        by = 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ])
        for (let k = 1; k < 5; k++) {
          const z = c + dx * k + dy * k * N.nx;
          if (z >= 0 && z < N.zu.length && N.zu[z]) {
            bx += dx / k;
            by += dy / k;
            break;
          }
        }
      const P = pfad(N, m, [x, y]);
      if (!P) continue;
      out.push({ x, y, yaw: azVon(bx || 1e-6, by), d });
    }
    return out;
  }
  function richte(W, fest, n, o = {}) {
    const D = GBGAFESTE.FESTE[fest] || GBGAFESTE.FESTE.kaffee,
      ach = W.achse || 0,
      AZ = [90, 0, 45, 135].map(a => (a + ach) % 360),
      N = NZ.netz(W, W.verbinde ? ORT.verbinde : null),
      St = W.strasse;
    // on foot one comes from where the street is open – and not at all if it does not lead to the gate
    if (St && St.fuss && St.naechste) {
      St.fuss = nahe(N, St.fuss[0], St.fuss[1], 7);
      if (!St.fuss) W.strasse = null;
    }
    if (W.fuss) W.fuss = nahe(N, W.fuss[0], W.fuss[1], 7);
    const m0 = mitte(N);
    let m = nahe(N, m0[0], m0[1], 4) ? m0 : (N.sitze[0] || { zuP: W.zugang[W.zugang.length - 1] }).zuP;
    const P0 = { fest, n, m, tisch: null, grill: null, pfosten: [], feuer: null, tanz: null, spiel: null, foto: null, zelte: [], leinwand: null, busch: [], laternen: [], ballons: [], dazu: [], stuehle: [], schief: [], uneben: {} }; // prettier-ignore
    // free ground, level enough for what goes there; where there is none, a little less level, farther off – and it is said
    // (L: what would do, the best first: [near what, w, d, further as for platz()]; nr: which of them it became)
    let nr = 0;
    const sucht = (was, ...L) => {
      const eben = N.hoch && EBEN[was];
      let e = null;
      for (const [i, [bei, w, d, q]] of L.entries()) {
        const f = platz(N, bei, w, d, eben ? { ...q, eben } : q);
        if (!f || (e && f.k >= e.k)) continue;
        e = f;
        nr = i;
        if (!f.k) break;
      }
      if (!eben || !e) return e;
      if (e.k >= eben.length) {
        P0.uneben[was] = [e.x, e.y];
        return null;
      }
      if (e.k) P0.schief.push({ was, x: e.x, y: e.y, g: NZ.lage(N, e.x, e.y, e.az, L[nr][1], L[nr][2]).g });
      return { x: e.x, y: e.y, az: e.az };
    };
    const weg = []; // [x, y, r] kept clear for something already placed
    // ---- seats from the house, where the garden has fewer than guests: its chairs in a round that is open to the door, near the seats there are
    const eigene = N.sitze.filter(s => s.art === 'sitzen' && !s.innen).length,
      fehlen = W.stuehle ? Math.max(0, Math.min(W.stuehle, n - eigene)) : 0;
    for (const k of fehlen ? [...new Set([fehlen, Math.min(fehlen, 4), Math.min(fehlen, 2)])] : []) {
      const r = k > 4 ? 1.4 : k > 2 ? 1.1 : 0.95,
        q = sucht('stuehle', [m, 2 * r + 0.8, 2 * r + 0.8, { az: AZ.slice(0, 2), min: eigene ? r + 1.2 : 0, max: 12 }]);
      if (!q) continue;
      const e = W.haus || { x: W.zugang[W.zugang.length - 1][0], y: W.zugang[W.zugang.length - 1][1] },
        auf = azVon(e.x - q.x, e.y - q.y),
        w = k > 3 ? 360 / (k + 0.8) : 85;
      for (let i = 0; i < k; i++) {
        const a = auf + 180 + (i - (k - 1) / 2) * w,
          x = q.x + Math.sin(a * RAD) * r,
          y = q.y + Math.cos(a * RAD) * r,
          yaw = (((a + 180) % 360) + 360) % 360;
        P0.stuehle.push({ x, y, az: (yaw + 90) % 360 });
        N.sitze.push({ id: 'stuhl:' + i, gr: 'stuehle', name: 'Stapelstuhl', x, y, yaw, h: 0.42, art: 'sitzen', gast: true, stuhl: true, wer: null, mal: 0, zuP: [x, y] }); // prettier-ignore
      }
      schliesse(N, P0.stuehle.map(p => ecken(p.x, p.y, p.az, 0.5, 0.5))); // prettier-ignore
      for (const s of N.sitze)
        if (s.stuhl)
          s.zuP = nahe(N, s.x + Math.sin(s.yaw * RAD) * 0.6, s.y + Math.cos(s.yaw * RAD) * 0.6, 0.45) || nahe(N, s.x, s.y, 1.6); // prettier-ignore
      N.sitze = N.sitze.filter(s => s.zuP);
      if (!eigene) P0.m = m = [q.x, q.y];
      weg.push([q.x, q.y, r + 0.5]);
      break;
    }
    // … and where it is too steep for (more of) them, blankets side by side on the grass: one looks down the slope (nobody sits on one in the snow, there they stand round the fire)
    if (N.hoch && P0.uneben.stuehle && P0.stuehle.length < fehlen && !D.winter) {
      const k = fehlen - P0.stuehle.length,
        b = Math.min(3, k),
        q = sucht('decken', [m, b * 0.95 + 0.5, Math.ceil(k / b) * 1.05 + 0.6, { az: AZ, min: weg.length || eigene ? 2.6 : 0, max: 14, meide: weg.slice() }]); // prettier-ignore
      if (q) {
        const gx = N.hoch(q.x + 1, q.y) - N.hoch(q.x - 1, q.y),
          gy = N.hoch(q.x, q.y + 1) - N.hoch(q.x, q.y - 1),
          yaw = azVon(-gx, -gy),
          [f, r] = [yaw * RAD, (yaw + 90) * RAD];
        for (let i = 0; i < k; i++) {
          const rei = Math.floor(i / b),
            u = ((i % b) - (Math.min(b, k - rei * b) - 1) / 2) * 0.95,
            v = (rei - (Math.ceil(k / b) - 1) / 2) * 1.05,
            x = q.x + Math.sin(r) * u + Math.sin(f) * v,
            y = q.y + Math.cos(r) * u + Math.cos(f) * v,
            zuP = nahe(N, x, y, 0.5);
          if (zuP) N.sitze.push({ id: 'decke:' + i, gr: 'decken', name: 'Decke im Gras', x, y, yaw, z: 0, h: 0.06, art: 'boden', decke: true, gast: true, wer: null, mal: 0, zuP }); // prettier-ignore
        }
        if (!eigene && !P0.stuehle.length) P0.m = m = [q.x, q.y];
        weg.push([q.x, q.y, 2]);
      }
    }
    if (P0.stuehle.length || D.winter || N.sitze.some(s => s.decke)) delete P0.uneben.stuehle;
    // ---- the table: a few steps from the seats, room to walk round it
    const beim = weg.length && !eigene ? weg[0][2] + 0.5 : 0, // (outside the round of chairs)
      t = sucht('tisch', [m, 2.7, 2.5, { az: AZ, min: Math.max(1.7, beim), max: 14, meide: weg.slice() }], [m, 1.8, 1.7, { az: AZ, min: Math.max(1.2, beim), max: 16, meide: weg.slice() }]); // prettier-ignore
    W.tisch = null;
    if (t) {
      const yaw = azVon(t.x - m[0], t.y - m[1]); // one comes from the seats
      W.tisch = { x: t.x, y: t.y, yaw, vor: 0.8 };
      P0.tisch = { x: t.x, y: t.y, az: blickAz(yaw) };
      schliesse(N, [ecken(t.x, t.y, P0.tisch.az, 1.2, 0.74)]);
      weg.push([t.x, t.y, 2.4]);
    }
    const tm = t ? [t.x, t.y] : m;
    // ---- the grill: near the table, not in anybody's face
    if (D.grill) {
      let g = D.kessel ? null : W.grill;
      if (!g && D.kessel) {
        // a tripod with a kettle over a fire of its own
        const q = sucht('kessel', [tm, 2.5, 2.7, { az: AZ, min: 2.7, max: 14 }]);
        W.grill = null;
        if (q) {
          g = W.grill = { x: q.x, y: q.y, yaw: azVon(q.x - tm[0], q.y - tm[1]), vor: 1, name: 'Kessel', kessel: true };
          schliesse(N, [kreis(q.x, q.y, 0.68)]);
        }
      } else if (!g) {
        const q = sucht('grill', [tm, 1.7, 1.9, { az: AZ, min: 2.2, max: 12 }]);
        if (q) {
          g = W.grill = {
            x: q.x,
            y: q.y,
            yaw: azVon(q.x - tm[0], q.y - tm[1]),
            vor: 0.78,
            rost: 10,
            name: 'Kugelgrill',
          };
          schliesse(N, [kreis(q.x, q.y, 0.36)]);
        }
      }
      if (g) {
        P0.grill = { x: g.x, y: g.y, az: blickAz(g.yaw), da: !!g.da, kessel: !!g.kessel };
        weg.push([g.x, g.y, 2]);
      }
    }
    // ---- a fire: the plan's, else the host's bowl with blankets round it
    if (D.feuer) {
      const f = (W.feuer || [])
        .slice()
        .sort((a, b) => Math.hypot(a.x - m[0], a.y - m[1]) - Math.hypot(b.x - m[0], b.y - m[1]))[0];
      if (f && Math.hypot(f.x - m[0], f.y - m[1]) < 30)
        P0.feuer = { x: f.x, y: f.y, id: f.id, da: true, r: f.r || 1.75 };
      else {
        const q = sucht('feuer', [m, 4.4, 4.4, { az: AZ, min: 4, max: 24, meide: weg }]);
        if (q) {
          P0.feuer = { x: q.x, y: q.y, da: false, r: 1.6 };
          if (!D.winter)
            for (let i = 0; i < 6; i++) {
              const a = 30 + i * 60,
                x = q.x + Math.sin(a * RAD) * 1.6,
                y = q.y + Math.cos(a * RAD) * 1.6;
              N.sitze.push({ id: 'feuer:' + i, gr: 'feuer', name: 'Decke am Feuer', x, y, yaw: (a + 180) % 360, z: 0, h: 0.06, art: 'boden', feuer: true, gast: true, wer: null, mal: 0, zuP: nahe(N, x, y, 0.8) }); // prettier-ignore
            }
          schliesse(N, [kreis(q.x, q.y, 0.42)]);
          N.sitze = N.sitze.filter(s => s.zuP);
        }
      }
      if (P0.feuer) weg.push([P0.feuer.x, P0.feuer.y, 3.4]);
    }
    // ---- four poles round the place
    const mi = t ? [(m[0] + t.x) / 2, (m[1] + t.y) / 2] : m,
      wa = ach * RAD;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const x = mi[0] + a * 3.1 * Math.cos(wa) + b * 2.7 * Math.sin(wa),
        y = mi[1] - a * 3.1 * Math.sin(wa) + b * 2.7 * Math.cos(wa),
        q = nahe(N, x, y, 1.6, (u, v) => N.weg[N.zelle(u, v)] < 0 && P0.pfosten.every(p => Math.hypot(p[0] - u, p[1] - v) > 2.6), 0.2); // prettier-ignore
      if (q) P0.pfosten.push(q);
    }
    schliesse(
      N,
      P0.pfosten.map(p => kreis(p[0], p[1], 0.05))
    );
    P0.mi = mi;
    // ---- a place to dance (and for what is played in a circle): on a hard floor if there is one, under the lights, else near
    const hart = W.plaetze
      .filter(p => p.hart)
      .map(p => [p.P.reduce((s, q) => s + q[0], 0) / p.P.length, p.P.reduce((s, q) => s + q[1], 0) / p.P.length]);
    for (const h of hart)
      if (!P0.tanz && Math.hypot(h[0] - mi[0], h[1] - mi[1]) < 14) {
        const q = sucht('tanz', [h, 3.4, 3, { az: AZ, max: 2, meide: weg.slice(0, 2) }]);
        if (q) P0.tanz = { x: q.x, y: q.y, r: 1.8, hart: true };
      }
    if (!P0.tanz) {
      const q = sucht('tanz', [mi, 4.4, 4.2, { az: AZ, max: 20, meide: weg }], [mi, 3.2, 3, { az: AZ, max: 24, meide: weg }]); // prettier-ignore
      if (q) P0.tanz = { x: q.x, y: q.y, r: 2 };
    }
    if (P0.tanz) weg.push([P0.tanz.x, P0.tanz.y, 2.6]);
    // ---- Wikingerschach: the real field, else a small one
    const spielt = D.prog.some(p => p[1] === 'spiel');
    if (spielt || o.alles) {
      const f = (w, d) => [m, w, d, { az: AZ, min: 3, max: 34, meide: weg.map(q => [q[0], q[1], q[2] + d / 2]) }],
        k = sucht('spiel', f(9.2, 5.4), f(6.6, 3.6)),
        g = k && !nr;
      if (k) {
        P0.spiel = Object.assign({ w: g ? 8 : 5.6, d: g ? 5 : 3, klein: !g }, k);
        weg.push([k.x, k.y, g ? 4.6 : 3.4]);
      }
    }
    // ---- the picture of them all: two rows, the camera four metres in front
    const fw = Math.max(3.2, Math.ceil(n / 2) * 0.62 + 1);
    P0.foto = sucht('foto', [
      mi,
      fw,
      5.6,
      { az: AZ.concat(AZ.map(a => (a + 180) % 360)), max: 26, meide: weg.slice(0, 2) },
    ]);
    // ---- tents for those who find no bed: level grass, away from the fire
    if (D.bett) {
      const k = Math.max(0, Math.ceil((n - (W.betten || 0)) / 2));
      for (let i = 0; i < k; i++) {
        const q = sucht('zelt', [P0.feuer ? [P0.feuer.x, P0.feuer.y] : m, 3.1, 2.9, { az: AZ, min: 6, max: 38, meide: weg }]); // prettier-ignore
        if (!q) break;
        P0.zelte.push(q);
        weg.push([q.x, q.y, 3.3]);
      }
      P0.zelteSoll = k;
    }
    // ---- the film: a sheet between two poles, blankets in front of it
    if (D.leinwand) {
      const A = Array.from({ length: 12 }, (_, i) => (i * 30 + ach) % 360),
        q = W.kino ? null : sucht('film', [m, 5, 6.8, { az: A, max: 34, meide: weg.slice(0, 2) }], [m, 4, 5.4, { az: A, max: 34, meide: weg.slice(0, 2) }]); // prettier-ignore
      let L = null;
      if (W.kino) L = Object.assign({ da: true }, W.kino);
      else if (q) {
        // the thing's front is az − 90; the sheet stands at the back edge of the rectangle
        const f = (q.az - 90) * RAD;
        L = { x: q.x - Math.sin(f) * 2.9, y: q.y - Math.cos(f) * 2.9, az: q.az, da: false };
      }
      if (L) {
        const f = (L.az - 90) * RAD,
          r = L.az * RAD;
        for (let i = 0; i < Math.max(8, n + 2); i++) {
          const rei = Math.floor(i / 4),
            u = ((i % 4) - 1.5) * 0.95 + (rei % 2 ? 0.35 : 0),
            v = 2.5 + rei * 1.05,
            x = L.x + Math.sin(f) * v + Math.sin(r) * u,
            y = L.y + Math.cos(f) * v + Math.cos(r) * u,
            zuP = nahe(N, x, y, 0.5);
          if (zuP) N.sitze.push({ id: 'film:' + i, gr: 'film', name: 'Decke vor der Leinwand', x, y, yaw: (L.az + 90) % 360, z: 0, h: 0.06, art: 'boden', nur: 'film', gast: true, wer: null, mal: 0, zuP }); // prettier-ignore
        }
        if (!L.da) schliesse(N, [ecken(L.x, L.y, L.az, 2.9, 0.12)]);
        P0.leinwand = L;
      }
    }
    // ---- balloons at the gate and at the table
    if (D.ballons) {
      const e = W.zugang[W.zugang.length - 1],
        g = nahe(N, e[0] + 1.1, e[1] - 0.6, 1.5, null, 0);
      if (g) P0.ballons.push(g);
      if (t) P0.ballons.push([t.x + Math.sin(P0.tisch.az * RAD) * 0.62, t.y + Math.cos(P0.tisch.az * RAD) * 0.62]);
      if (P0.pfosten[0]) P0.ballons.push(P0.pfosten[0], P0.pfosten[2] || P0.pfosten[0]);
    }
    if (!(W.klos || []).length && o.klo) {
      // a hired cabin, a little aside, its door towards the party
      const q = sucht('klo', [m, 1.7, 2.6, { az: AZ.concat(AZ.map(a => (a + 180) % 360)), min: 9, max: 28, meide: weg, ok: (x, y, az) => Math.abs(NZ.dreh((az + 270) % 360, azVon(m[0] - x, m[1] - y))) < 100 }]); // prettier-ignore
      if (q) {
        const f = (q.az - 90) * RAD,
          x = q.x - Math.sin(f) * 0.6,
          y = q.y - Math.cos(f) * 0.6;
        P0.klo = { x, y, az: q.az };
        W.klos = [{ name: 'Mietklo', x, y, yaw: (q.az + 90) % 360, vor: 1.12 }];
        schliesse(N, [ecken(x, y, q.az, 1.16, 1.16)]);
      }
    }
    if (!(W.klos || []).length) P0.busch = buesche(N, m);
    if (W.verbinde) marken(N, [m, W.zugang[0], ...N.orte.map(o => o.zuP)]);
    // the way home, a point every two metres
    const H = pfad(N, nahe(N, mi[0], mi[1], 4) || m, W.zugang[0]) || [];
    W.heimweg = [];
    W.heimLang = 0;
    let s = 0;
    for (let i = 0; i + 1 < H.length; i++) {
      const l = Math.hypot(H[i + 1][0] - H[i][0], H[i + 1][1] - H[i][1]);
      for (; s < l; s += 2)
        W.heimweg.push([H[i][0] + ((H[i + 1][0] - H[i][0]) * s) / l, H[i][1] + ((H[i + 1][1] - H[i][1]) * s) / l]);
      s -= l;
      W.heimLang += l;
    }
    return { N, P0 };
  }
  return { richte, mitte, buesche, blickAz, kreis };
})();
if (typeof window !== 'undefined') window.GBGAPLATZ = GBGAPLATZ;
