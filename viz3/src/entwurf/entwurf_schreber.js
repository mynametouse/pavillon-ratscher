// ===================== entwurf 4s: allotments, drawn like a flat (ENTSCHREBER, pure) =====================
// Falko, 31.12.2026 (F17, package 4): „Schrebergarten 300 m² nach den Regeln für Kleingärten … Jede Vorlage auf jedes legen, ansehen, nachbessern.“ The large engine lays the vegetables first, in the
// sunniest middle, and everything else round them: ten of seventeen themes got one and the same plan, and the water garden had no water. Here each theme has a ground plan of its own, and the beds
// are what it is made of: in quarters round a crossing, in rows across the whole width, in a ring round the hammock, left and right of a long table (entwurf_schreber_plaene.js).
//   ENTSCHREBER.gilt(L, K, W, o)     is this garden drawn here? (a plot in a colony, nothing somebody has put somewhere himself)
//   ENTSCHREBER.terrasse(Z)          → { u0, u1, d } the terrace before the hut: fifteen square metres, moved to the side the gate is on, so that the way from there ends on it
//   ENTSCHREBER.lege(Z)              → true, or false where no room is large enough (then ENTPLAN goes on as it does everywhere)
//     Z: the tools of ENTZEICHNER.an and { frei, tb, ter, o }
// What the sites ask for (docs/features/kleingarten.md): a third for fruit and vegetables, one hut, a pond of eight square metres at most, a greenhouse of six, little paving, no field of bare gravel,
// play equipment one can carry away. Along the border stands a row of berries (entwurf_pflanzung.js randhecke), everything here keeps clear of it.
// An allotment has been somebody's garden before: mostly a paved way leads from the gate straight to the hut, and an apple tree stands where it pleased him. Both stay, and the plan is drawn round
// them (E.alt, E.staemme).
import { GBFORM } from '../gbau/gb_form.js';
import { ENTPFLANZ } from './entwurf_pflanzung.js';
import { ENTPARZELLE } from './entwurf_schreber_plaene.js';
import { ENTWORTE } from './entwurf_worte.js';
import { ENTZEICHNER } from './entwurf_zeichner.js';
export const ENTSCHREBER = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    T = ENTWORTE.T,
    GROSS = 620, // (m² of garden: what is larger has room for the parts of a large plot)
    PFLASTER = 15, // (m² of paving beside the hut: what Hannover allows, Berlin asks for even less)
    S = 0.1, // (metres from one line to the next, looking for the largest room)
    r2 = v => Math.round(v * 100) / 100,
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const gilt = (L, K, W, o = {}) => !!W.schreber && L.typ.garten > 70 && L.typ.garten < GROSS && !!ENTPARZELLE.THEMEN[K.id] && !(o.ecken || []).length && !(W.fest && W.fest.haus); // prettier-ignore

  // ---------------- the terrace ----------------
  function terrasse(Z) {
    const { L, R } = Z,
      g = L.gate && R.lok(...L.gate),
      gut = (u, v) => {
        const k = R.zelle(u, v);
        return k >= 0 && L.innen[k] && !L.bau[k] && !L.wasser[k] && !L.hart[k] && L.dG[k] > 0.5;
      },
      lauf = (s, d) => {
        let u = 0;
        while (u < 7 && [0.35, d * 0.5, d - 0.1].every(v => gut(s * (u + 0.1), v))) u += 0.1;
        return u;
      };
    for (const d of [3, 2.6, 2.2]) {
      const [li, re] = [lauf(-1, d), lauf(1, d)],
        b = Math.min(PFLASTER / d, li + re);
      if (b < 2.6) continue;
      // (before the hut, the door in it; from there to where the way from the gate comes in)
      let u0 = clamp(Math.max(L.h.u0, -b / 2), -li, -0.8),
        u1 = Math.min(u0 + b, re);
      if (g && g[1] > d + 3) {
        if (g[0] + 0.65 > u1 && g[0] < 5.2) u1 = Math.min(re, g[0] + 0.65);
        if (g[0] - 0.65 < u0 && g[0] > -5.2) ((u0 = Math.max(-li, g[0] - 0.65)), (u1 = Math.min(u1, u0 + b)));
        u0 = Math.max(u0, Math.min(-0.8, u1 - b));
        u1 = Math.max(0.8, Math.min(u1, u0 + b));
      }
      return { u0, u1, d };
    }
    return null;
  }

  // the ways of today as middle lines → [{ f: the area, L: [[u, v] …], b }]
  function heute(Z) {
    const { L, R, flaechen } = Z;
    return flaechen
      .filter(f => f.art === 'bestand' && f.was !== 'parkplatz' && f.was !== 'hof')
      .flatMap(f => {
        if (f.linie) return [{ f, L: f.linie.map(p => R.lok(p[0], p[1])), b: f.b }];
        if (!f.P) return [];
        // (paving somebody has drawn as an area: long and narrow it is a way)
        const P = f.P.map(p => R.lok(p[0], p[1])),
          k = P.map((p, i) => [p, P[(i + 1) % P.length]]).reduce((a, b) => (weit(...b) > weit(...a) ? b : a)),
          l = weit(...k) || 1,
          e = [(k[1][0] - k[0][0]) / l, (k[1][1] - k[0][1]) / l],
          S = P.map(p => (p[0] - k[0][0]) * e[0] + (p[1] - k[0][1]) * e[1]),
          Q = P.map(p => (p[1] - k[0][1]) * e[0] - (p[0] - k[0][0]) * e[1]),
          [s0, s1, q0, q1] = [Math.min(...S), Math.max(...S), Math.min(...Q), Math.max(...Q)],
          b = q1 - q0,
          m = (q0 + q1) / 2,
          ort = s => [k[0][0] + e[0] * s - e[1] * m, k[0][1] + e[1] * s + e[0] * m];
        return b < 2.2 && s1 - s0 > 3 * b && Math.abs(GBFORM.inhalt(f.P)) > 0.7 * b * (s1 - s0) ? [{ f, L: [ort(s0), ort(s1)], b: r2(b) }] : []; // prettier-ignore
      });
  }
  // … and the longest piece of it in a frame, if it runs along it → { f, b, x, y0, y1 }
  function darin(w, p0, q, a) {
    const P = w.L.map(p => [(p[0] - p0[0]) * q[0] + (p[1] - p0[1]) * q[1], (p[0] - p0[0]) * a[0] + (p[1] - p0[1]) * a[1]]); // prettier-ignore
    let best = null;
    for (let i = 1; i < P.length; i++) {
      const [A, B] = [P[i - 1], P[i]],
        dy = Math.abs(B[1] - A[1]);
      if (dy > 2.5 && Math.abs(B[0] - A[0]) < Math.min(0.14 * dy, 0.7) && (!best || dy > best.y1 - best.y0)) best = { f: w.f, b: w.b, x: (A[0] + B[0]) / 2, y0: Math.min(A[1], B[1]), y1: Math.max(A[1], B[1]) }; // prettier-ignore
    }
    return best;
  }

  // ---------------- the rooms ----------------
  // the largest rectangles clear of the berries along the border, first before the terrace or beside it, then beside the hut → [{ p0, a, q, x0, x1, w, d, an: the edge they begin at, alt: the way of
  // today that leads through }]
  function raeume(Z, rand) {
    const { L, R, art, tb } = Z,
      bd = L.site.boundary,
      h = L.h,
      da = [], // [u0, v0, u1, v1] what is taken
      staemme = (L.site.trees || []).map(q => R.lok(q[0], q[1])),
      wege = heute(Z),
      // (weg: the way of today one may draw round)
      gut = (u, v, weg) => {
        const k = R.zelle(u, v);
        if (k < 0 || !L.gebiet[k] || L.bau[k] || L.wasser[k] || ((L.hart[k] || art[k]) && !(weg && art[k] === weg.f.nr)) || L.dH[k] < 0.5) return false; // prettier-ignore
        if (da.some(e => u > e[0] && u < e[2] && v > e[1] && v < e[3])) return false;
        return GBFORM.abstand(bd, ...R.welt(u, v)) >= rand;
      },
      weit = 24,
      vorn = [
        { p0: [0, tb.v1], a: [0, 1], q: [1, 0], s: [-weit, weit], an: [tb.u0, tb.u1] },
        { p0: [tb.u1, 0], a: [1, 0], q: [0, 1], s: [-weit, weit], an: [tb.v0, tb.v1] },
        { p0: [tb.u0, 0], a: [-1, 0], q: [0, 1], s: [-weit, weit], an: [tb.v0, tb.v1] },
        ...(L.haus ? [] : [{ p0: [0, tb.v0], a: [0, -1], q: [1, 0], s: [-weit, weit], an: [tb.u0, tb.u1] }]),
      ],
      // (beside the hut, along its wall a passage)
      neben = L.haus
        ? [1, -1].map(s => ({ p0: [0, tb.v0 + 0.1], a: [0, -1], q: [1, 0], s: s > 0 ? [h.u1 + 0.8, weit] : [-weit, h.u0 - 0.8], an: s > 0 ? [h.u1 + 0.8, h.u1 + 3] : [h.u0 - 3, h.u0 - 0.8] })) // prettier-ignore
        : [],
      aus = [];
    const suche = (k, wert) => {
      // (round the way of today where it runs along the room and almost through it, else beside it)
      const mit = wege.map(w => darin(w, k.p0, k.q, k.a)).filter(w => w && w.y0 < 1.5).map(w => [w, eins(k, wert * 1.15, w)]), // prettier-ignore
        gut = mit.filter(([w, e]) => e && w.x - w.b / 2 > e.x0 - 0.05 && w.x + w.b / 2 < e.x1 + 0.05 && w.y1 > 0.7 * e.d).map(([w, e]) => ({ ...e, alt: w })); // prettier-ignore
      return [eins(k, wert), ...gut].filter(Boolean).reduce((a, b) => (a && a.x >= b.x ? a : b), null);
    };
    const eins = (k, wert, weg) => {
      const n = Math.round((k.s[1] - k.s[0]) / S);
      let best = null;
      const l = Array.from({ length: n }, (_, i) => {
        const x = k.s[0] + (i + 0.5) * S;
        let y = 0.12;
        while (y < 18 && gut(k.p0[0] + k.q[0] * x + k.a[0] * y, k.p0[1] + k.q[1] * x + k.a[1] * y, weg)) y += S;
        return y < 0.2 ? 0 : y;
      });
      for (let i = 0; i < n; i++) {
        let d = 99;
        for (let j = i; j < n && j - i < 140; j++) {
          d = Math.min(d, l[j]);
          if (d < 2.4) break;
          const w = (j - i + 1) * S,
            [x0, x1] = [k.s[0] + i * S, k.s[0] + (j + 1) * S];
          if (w < 2.4 || Math.min(x1, k.an[1]) - Math.max(x0, k.an[0]) < 1.1) continue;
          // (an old tree in it: what can stand there is known later, but a room without one is the better one)
          const m = staemme.filter(t => {
              const [u, v] = [t[0] - k.p0[0], t[1] - k.p0[1]],
                x = u * k.q[0] + v * k.q[1],
                y = u * k.a[0] + v * k.a[1];
              return x > x0 && x < x1 && y > 0 && y < d;
            }).length,
            x = w * d * clamp(Math.min(w, d) / 5.5, 0.3, 1) * wert * (1 - 0.1 * m);
          if (!best || x > best.x) best = { ...k, x, x0, x1, w, d };
        }
      }
      return best;
    };
    for (let i = 0; i < 3; i++) {
      const O = [...vorn.map(k => suche(k, 1)), ...(i ? neben.map(k => suche(k, 1.25)) : [])].filter(Boolean);
      if (!O.length) break;
      const b = O.reduce((p, q) => (q.x > p.x ? q : p));
      if (b.w * b.d < (i ? 9 : 40)) break;
      aus.push(b);
      const E = [[b.x0, 0], [b.x1, b.d]].map(([x, y]) => [b.p0[0] + b.q[0] * x + b.a[0] * y, b.p0[1] + b.q[1] * x + b.a[1] * y]), // prettier-ignore
        g = 0.55; // (so much is planted between two of them)
      da.push([Math.min(E[0][0], E[1][0]) - g, Math.min(E[0][1], E[1][1]) - g, Math.max(E[0][0], E[1][0]) + g, Math.max(E[0][1], E[1][1]) + g]); // prettier-ignore
    }
    return aus;
  }
  // one of them, ready to be drawn in: x to the right, y away from the terrace, the narrower side of the way always on the right → E (entwurf_schreber_teile.js)
  function zimmer(Z, f, V, rand) {
    const { L, K, W, R, o } = Z,
      { w, d } = f,
      rahmen = s => (s ? { o: [0, 1].map(i => f.p0[i] + f.q[i] * f.x1), q: f.q.map(v => -v), a: f.a, w, d } : { o: [0, 1].map(i => f.p0[i] + f.q[i] * f.x0), q: f.q, a: f.a, w, d }), // prettier-ignore
      tor = z => {
        const G = L.gate && z.rein(R.lok(...L.gate));
        return G && G[1] > d - 0.6 && G[1] < d + rand + 2.5 && G[0] > -rand - 0.6 && G[0] < w + rand + 0.6 ? G : null;
      },
      // (the edge of the terrace, in the frame)
      kante = s => (s ? [f.x1 - f.an[1], f.x1 - f.an[0]] : [f.an[0] - f.x0, f.an[1] - f.x0]),
      z0 = ENTZEICHNER.an(Z, rahmen(false)),
      G0 = tor(z0),
      m0 = kante(false),
      // (the way runs on the side the gate is on; where there is none at its end, on the side of the terrace)
      um = f.alt ? f.alt.x - f.x0 < w / 2 : G0 ? G0[0] < w / 2 : Math.abs((m0[0] + m0[1]) / 2 - w / 2) > 0.1 * w ? (m0[0] + m0[1]) / 2 < w / 2 : !!o.spiegel, // prettier-ignore
      F = rahmen(um),
      z = ENTZEICHNER.an(Z, F),
      G = tor(z),
      weg = V.weg || {},
      staemme = (L.site.trees || []).map(t => [...z.rein(R.lok(t[0], t[1])), t[3] || 0.2]).filter(t => t[0] > -2 && t[0] < w + 2 && t[1] > -2 && t[1] < d + 2); // prettier-ignore
    let b = W.stufenlos ? 1.3 : weg.b || 1.1,
      xw;
    if (f.alt) {
      b = f.alt.b;
      xw = um ? f.x1 - f.alt.x : f.alt.x - f.x0;
    } else {
      const wo = weg.x ?? 0.68,
        // (straight from the gate to the hut, unless the plan is about its middle)
        roh = wo === 'mitte' ? (G ? clamp(G[0], 0.4 * w, 0.6 * w) : w / 2) : wo === 'rand' ? w : G ? G[0] : wo * w;
      xw = w - roh - b / 2 < 1 ? w - b / 2 : clamp(roh, w / 2, w - b / 2);
      // (past an old trunk: half a metre of ground on that side)
      const eng = x => staemme.some(t => t[1] > -0.3 && t[1] < d && Math.abs(t[0] - x) < b / 2 + 0.45);
      if (eng(xw))
        for (let i = 1; i < 13; i++) {
          const x = [xw - i * 0.1, xw + i * 0.1].find(x => x > 0.4 * w && x <= w - b / 2 && !eng(x));
          if (x !== undefined) {
            xw = x;
            break;
          }
        }
    }
    const luft = f.alt ? 0.08 : 0; // (what is paved already is not touched)
    return { Z, z, L, K, W, V, w, d, F, b, xw, xl: xw - b / 2 - luft, xr: xw + b / 2 + luft, G, alt: f.alt || null, durch: !!G || !!(f.alt && f.alt.y1 > d - 0.6), ter: kante(um), staemme, baum: [], rand, sitze: [] }; // prettier-ignore
  }

  // ---------------- one garden ----------------
  function lege(Z) {
    const { L, K, W, R, o, klein, raum, flaechen } = Z,
      V = ENTPARZELLE.THEMEN[K.id],
      // (the berries along the border, and half a metre to pick them from)
      rand = ENTPFLANZ.randhecke(L, K, W, o, { klar: true }).innen + 0.5,
      F = raeume(Z, rand);
    if (!F.length) return false;
    const E = zimmer(Z, F[0], V, rand),
      Zi = [E];
    klein.neben = V.weg.fest || V.weg.belag;
    V.plan(E);
    for (const f of F.slice(1)) {
      const E2 = Object.assign(zimmer(Z, f, V, rand), { erst: E, nr: Zi.length });
      ENTPARZELLE.neben(E2, Zi);
      Zi.push(E2);
    }
    ENTPARZELLE.baeume(Z, Zi);
    for (const k of Object.keys(raum)) if (raum[k] && raum[k].m2 !== undefined && raum[k].m2 < 1 && k !== 'terrasse') delete raum[k]; // prettier-ignore
    if (!raum.kueche) return false;
    // (the way from the gate is drawn, or there since long: nothing has to look for another one)
    const g = L.gate && R.lok(...L.gate);
    klein.tor = !!E.G && (!E.alt || (weit(E.z.p(E.xw, E.alt.y1), g) < 1.6 && E.alt.y0 < 0.6));
    klein.linie = (V.weg || {}).weich ? 'fluss' : 'gerade';
    klein.busch = V.busch || ['johannisbeere-rot', 'johannisbeere-gold', 'aronia'];
    klein.wegbelag = (V.weg || {}).fest || (V.weg || {}).belag || 'kies';
    for (const f of flaechen) if (f.grund === undefined) f.grund = '';
    return (klein.gelegt = true);
  }
  return { gilt, terrasse, raeume, lege, T };
})();
