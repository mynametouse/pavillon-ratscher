// ===================== entwurf 19: a garden somebody changes, and what stays as it is (ENTHALT, pure) =====================
// Falko, 28.12.2026, 17:09: „zunächst als 2d zeichnung für anpassungen und anschließender 3d darstellung“
// Whoever moves one place wants to find all the others where they were. So a changed garden is drawn again with everything it had: each room keeps its figure, each part of a large plot its
// land, and only what somebody has touched looks for its place, as near as possible to where he let it go. Ways, beds and trees close round it (what can be done to a garden: entwurf_wandel.js).
//   ENTHALT.ist(D)             → plan, how a garden stands: plain data that can be stored
//       { raeume: { id: { m: [x, y], P, w, d, r, name, art, …, nach: [x, y], mal } }, fuell: [{ art, P }], teile: { karte, raster, zonen: [{ nr, art, saat, hat, orte, dazu }] }, achse }
//         nach: somebody has put it there (an entry without P is new)     mal: so many times as large as it was
//         hat: the ready-made corners a part has, orte: { id: { m, r, g } } where they stand, dazu: what somebody has added to them
//         wunsch: what the programme asked for (gemuese, spiel, wasser, …)
//   ENTHALT.fuer(L, plan)      → H, as ENTPLAN reads it, or null without a plan:   H.da(id) the entry   H.reihe: the ids, those somebody has touched first
//       H.figur(id, { frei, gut, nein }) → { q, P, weit, klein } or null     frei: mask of the ground nobody has yet, gut: of the ground that suits it, nein(q): a sentence that says why not, or ''
//       H.raum(id) where a room is or will be (house grid)     H.andere(id, wo) mask of the rooms that stay     H.mit(id) what it has besides its figure
//       H.teile(winkel) → { nr, haus: mask of the house garden, zonen, schnitte } or null     H.wieder(X): what a free piece was before
//   ENTHALT.programm(W, plan)  the programme as it was, and as somebody has changed it (plan.wunsch)
//   ENTHALT.ecken(plan)        the ready-made corners of the plan, as ENTWURF.schritte takes them
//   ENTHALT.karte(L, teile)    the map of the parts, cell → number (HAUS: the house garden), whatever raster it was stored with     ENTHALT.teile(L, nr, zonen, schnitte?) → what a plan stores of it (without schnitte the lines ways keep to are read from the map)
import { GBFORM } from '../gbau/gb_form.js';
import { ENTRASTER } from './entwurf_raster.js';
export const ENTHALT = (() => {
  const r2 = v => Math.round(v * 100) / 100,
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    HAUS = 255,
    WUNSCH = ['gemuese', 'spiel', 'wasser', 'feuer', 'haus', 'schuppen', 'fest', 'muss', 'bereiche', 'eckenWunsch', 'zuViel'],
    // the rooms of the house garden that have a place of their own; all else (ways, beds, front garden) follows from them
    RAUM = /^(mitte|stufe\d|ziel|kueche|hof|spiel|wasser|feuer|haeuschen|ecke-.+)$/,
    MIT = ['ecke', 'baum', 'sucht', 'g', 'quer', 'bank', 'feuerschale', 'schuppen', 'haus', 'eben', 'hub', 'hoehe', 'kreise', 'klein']; // prettier-ignore

  // ---------------- how it stands ----------------
  function ist(D) {
    const R = D.L.R,
      achse = D.flaechen.some(f => f.id === 'rondell'),
      raeume = {};
    for (const f of D.flaechen) {
      if (f.zone || !f.P || !RAUM.test(f.id) || raeume[f.id]) continue;
      // (what hangs on the axis is drawn with it)
      if (achse && (f.id === 'mitte' || (f.id === 'ziel' && f.drueber))) continue;
      const m = f.m ? R.welt(f.m[0], f.m[1]) : GBFORM.mitte(f.P),
        e = { m: m.map(r2), P: f.P, w: r2(f.w || 0), d: r2(f.d || 0), r: r2(f.r || 0), name: f.name, art: f.art, m2: f.m2 }; // prettier-ignore
      for (const k of MIT) if (f[k] !== undefined && f[k] !== null && f[k] !== false) e[k] = f[k];
      const als = Object.keys(D.raum).filter(k => D.raum[k] === f && k !== f.id);
      if (als.length) e.als = als;
      raeume[f.id] = e;
    }
    const plan = { raeume, fuell: D.flaechen.filter(f => /^fuell/.test(f.id) && f.P).map(f => ({ art: f.art, P: f.P })) }; // prettier-ignore
    if (achse) plan.achse = true;
    plan.wunsch = Object.fromEntries(WUNSCH.map(k => [k, D.W[k] ?? null]));
    // (what somebody has said about the lawn and the terrace goes on holding)
    const alt = (D.o && D.o.plan) || {};
    for (const k of ['terrasse', 'mitteArt']) if (alt[k]) plan[k] = alt[k];
    if (D.bereiche) {
      const nr = Uint8Array.from(D.bereiche.nr);
      for (let k = 0; k < R.n; k++) if (D.bereiche.H[k]) nr[k] = HAUS;
      const Z = (D.ausbau || {}).zonen || [];
      plan.teile = teile(
        D.L,
        nr,
        D.bereiche.zonen.map(z => {
          const a = Z.find(q => q.nr === z.nr) || {},
            orte = {};
          for (const f of a.raeume || []) if (f.ecke) orte[f.ecke] = { m: R.welt(f.m[0], f.m[1]).map(r2), r: f.r, g: f.g }; // prettier-ignore
          return { nr: z.nr, art: z.art, saat: z.saat || 0, hat: (a.hat || []).filter(id => !(z.dazu || []).includes(id)), orte, ...(z.dazu && z.dazu.length ? { dazu: z.dazu } : null) }; // prettier-ignore
        }),
        (D.bereiche.schnitte || []).map(s => ({ x: s.x, d: s.d }))
      );
    }
    return plan;
  }

  // ---------------- the map of the parts ----------------
  // (run lengths: a map of ten thousand cells becomes a few hundred numbers)
  function packe(nr) {
    const aus = [];
    for (let i = 0; i < nr.length;) {
      let j = i;
      while (j < nr.length && nr[j] === nr[i]) j++;
      aus.push(nr[i].toString(36) + ':' + (j - i).toString(36));
      i = j;
    }
    return aus.join(' ');
  }
  function entpacke(text, n) {
    const nr = new Uint8Array(n);
    let i = 0;
    for (const s of text ? text.split(' ') : []) {
      const [v, l] = s.split(':').map(x => parseInt(x, 36));
      nr.fill(v, i, Math.min(n, i + l));
      i += l;
    }
    return nr;
  }
  const teile = (L, nr, zonen, schnitte) => {
    const R = L.R;
    return { karte: packe(nr), raster: [...R.O, ...R.V, R.q, R.u0, R.v0, R.nu, R.nv], zonen, ...(schnitte && { schnitte }) }; // prettier-ignore
  };
  function karte(L, T) {
    const R = L.R,
      [ox, oy, vx, vy, q, u0, v0, nu, nv] = T.raster,
      nr = entpacke(T.karte, nu * nv);
    if ([...R.O, ...R.V, R.q, R.u0, R.v0, R.nu, R.nv].every((v, i) => Math.abs(v - T.raster[i]) < 1e-6)) return nr;
    // (the plot has been read anew and lies on other cells: each asks where it was)
    return Uint8Array.from({ length: R.n }, (_, k) => {
      const [x, y] = R.welt(...R.ort(k)),
        i = Math.floor(((x - ox) * vy - (y - oy) * vx - u0) / q),
        j = Math.floor(((x - ox) * vx + (y - oy) * vy - v0) / q);
      return i < 0 || j < 0 || i >= nu || j >= nv ? 0 : nr[j * nu + i];
    });
  }
  // where two parts meet in a straight line: { x: 0 across, 1 along, d } in the grid turned by winkel (ways keep to these lines)
  function linien(R, nr, winkel) {
    const c = Math.cos((winkel * Math.PI) / 180),
      s = Math.sin((winkel * Math.PI) / 180),
      S = [new Map(), new Map()],
      merke = (u, v) => {
        for (const [x, w] of [u * c + v * s, -u * s + v * c].entries()) {
          const b = Math.round(w / R.q),
            e = S[x].get(b) || S[x].set(b, { n: 0, d: 0 }).get(b);
          e.n++;
          e.d += w;
        }
      };
    for (let k = 0; k < R.n; k++) {
      if (!nr[k]) continue;
      const [u, v] = R.ort(k);
      if ((k + 1) % R.nu && nr[k + 1] && nr[k + 1] !== nr[k]) merke(u + R.q / 2, v);
      if (nr[k + R.nu] && nr[k + R.nu] !== nr[k]) merke(u, v + R.q / 2);
    }
    return S.flatMap((M, x) => [...M.values()].filter(e => e.n * R.q > 4.5).map(e => ({ x, d: e.d / e.n })));
  }

  // ---------------- as the plan reads it ----------------
  function fuer(L, plan) {
    if (!plan) return null;
    const R = L.R,
      E = plan.raeume || {},
      da = id => E[id] || null,
      lok = p => R.lok(p[0], p[1]),
      neu = e => !!(e.nach || e.mal || !e.P),
      // whose turn is it: first what somebody has put somewhere, then what stays, and at last what still looks for a place
      rang = e => (!e.P ? 2 : neu(e) ? 0 : 1);
    // the figure of a room: where it stood, if the ground is still free, else as near as it can be to where somebody wants it, at last a little smaller
    function figur(id, { frei, gut = frei, nein = () => '' }) {
      const e = E[id];
      if (!e || !e.P) return null;
      const m0 = lok(e.m),
        wo = e.nach ? lok(e.nach) : m0,
        s0 = Math.sqrt(e.mal || 1),
        q = (m, s) => ({ m, w: e.w * s, d: e.d * s, r: (e.r || 0) * s, m2: (e.m2 || e.w * e.d) * s * s, az: e.quer ? 45 : 0 }); // prettier-ignore
      if (!neu(e)) {
        const Z = R.maske(e.P);
        let [n, da] = [0, 0];
        for (let k = 0; k < R.n; k++) if (Z[k]) [n, da] = [n + 1, da + (frei[k] ? 1 : 0)];
        if (n && da > 0.97 * n) return { q: q(m0, 1), P: e.P, weit: 0, klein: 1 };
      }
      const C = [];
      for (let k = 0; k < R.n; k++) if (gut[k]) C.push([k, weit(R.ort(k), wo)]);
      C.sort((a, b) => a[1] - b[1]);
      const k0 = R.zelle(wo[0], wo[1]),
        Q = e.P.map(p => [...lok(p).map((c, i) => c - m0[i]), p[2]]),
        // (a hut does not shrink by itself, and nobody gives up a good size for a step to the side)
        STUFEN = e.haus ? [1] : s0 > 1.02 ? [1, 0.95, 0.9, 1 / s0] : [1, 0.9, 0.8, 0.7],
        strafe = t => (1 - t) * 12;
      let best = null;
      for (const t of STUFEN) {
        if (best && best.x <= strafe(t)) break;
        const s = s0 * t,
          F = Q.map(p => [p[0] * s, p[1] * s, p[2]]),
          K = GBFORM.kasten(F),
          Z = [];
        for (let j = Math.floor(K[2] / R.q); j <= K[3] / R.q; j++)
          for (let i = Math.floor(K[0] / R.q); i <= K[1] / R.q; i++) if (GBFORM.drin(F, i * R.q, j * R.q)) Z.push(j * R.nu + i); // prettier-ignore
        const geht = k => {
          let schlecht = 0;
          for (const dz of Z) if (!gut[k + dz] && ++schlecht > 0.015 * Z.length) return false;
          return Z.length > 0;
        };
        for (const [k, d] of k0 >= 0 ? [[k0, 0], ...C] : C) {
          if (best && d + strafe(t) >= best.x) break;
          if (!geht(k)) continue;
          const m = d ? R.ort(k) : wo,
            x = q(m, s);
          if (nein(x)) continue;
          best = { x: d + strafe(t), q: x, weit: d, klein: t, P: F.map(p => [...R.welt(m[0] + p[0], m[1] + p[1]).map(r2), ...(p[2] ? [1] : [])]) }; // prettier-ignore
          break;
        }
      }
      return best;
    }
    return {
      plan,
      da,
      neu: id => !!E[id] && neu(E[id]),
      reihe: Object.keys(E).sort((a, b) => rang(E[a]) - rang(E[b])),
      figur,
      mit: id => ({ name: E[id].name, ...Object.fromEntries(MIT.filter(k => k in E[id]).map(k => [k, E[id][k]])) }),
      raum(id) {
        const e = E[id] || Object.values(E).find(x => (x.als || []).includes(id));
        return e ? { ...e, m: lok(e.nach || e.m) } : null;
      },
      // (whoever drops a place right on another one wants that one to give way; beside it, it makes room itself)
      andere(id, wo) {
        const M = new Uint8Array(R.n),
          k0 = R.zelle(wo[0], wo[1]);
        for (const [i, e] of Object.entries(E)) {
          if (i === id || !e.P || neu(e) || /^(mitte|stufe\d)$/.test(i)) continue;
          const Z = R.maske(e.P);
          if (neu(E[id]) && k0 >= 0 && Z[k0]) continue;
          for (let k = 0; k < R.n; k++) if (Z[k]) M[k] = 1;
        }
        return M;
      },
      ort: id => (E[id] && E[id].nach ? lok(E[id].nach) : E[id] && E[id].m ? lok(E[id].m) : null),
      // a free piece becomes again what lay there: the old piece that covers most of it
      wieder(X) {
        let best = null;
        for (const f of plan.fuell || []) {
          const Z = R.maske(f.P);
          let n = 0;
          for (let k = 0; k < R.n; k++) if (Z[k] && X[k]) n++;
          if (n && (!best || n > best.n)) best = { n, art: f.art };
        }
        return best && best.art;
      },
      teile(winkel) {
        const T = plan.teile;
        if (!T) return null;
        const nr = karte(L, T),
          haus = nr.map(v => (v === HAUS ? 1 : 0)),
          zonen = T.zonen.map(z => {
            const Z = nr.map(v => (v === z.nr ? 1 : 0));
            let [u, v, n] = [0, 0, 0];
            for (let k = 0; k < R.n; k++) if (Z[k]) [u, v, n] = [u + R.ort(k)[0], v + R.ort(k)[1], n + 1];
            return { ...z, Z, m: [u / (n || 1), v / (n || 1)], m2: n * R.q * R.q, orte: Object.fromEntries(Object.entries(z.orte || {}).map(([id, o]) => [id, { ...o, m: lok(o.m) }])) }; // prettier-ignore
          });
        const schnitte = winkel === null ? [] : T.schnitte || linien(R, nr, winkel);
        for (let k = 0; k < R.n; k++) if (nr[k] === HAUS) nr[k] = 0;
        return { nr, haus, zonen: zonen.filter(z => z.m2 > 15), schnitte };
      },
    };
  }

  // the programme it was drawn with (what is taken out or put in changes it: entwurf_wandel.js)
  const programm = (W, plan) => Object.assign(W, JSON.parse(JSON.stringify(plan.wunsch || {})));
  const ecken = plan =>
    Object.values(plan.raeume || {})
      .filter(e => e.ecke)
      .map(e => ({ id: e.ecke, m: null, g: e.g ?? 1 }));

  return { ist, fuer, programm, ecken, karte, teile, packe, entpacke, linien, HAUS, segD: ENTRASTER.segD };
})();
