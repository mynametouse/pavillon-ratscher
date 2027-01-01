// ===================== bau3d: the open gate in a gap (BAULINIETOR, pure) =====================
// Where one goes in through a fence, a hedge or a wall – the place the visitor comes in by, a way that leaves the garden, the drive of a garage, the gate a fence says it has –
// two posts stand at the edges of the gap and a leaf hangs open between them, in the make of what stands beside it; a drive has two leaves. A leaf opens into the garden, keeps
// clear of trunks, beds, walls and water and hangs as high as the ground wants it; where there is no room for one, the gap stays as open as it was.
//   BAULINIETOR.finde(L, H, id) → the gates of one line: [{ id, art: 'tor' | 'zufahrt', p, q: the middles of its posts [x, y], n: to the line's left, licht: m between the posts,
//                                hoch: its leaf, fluegel: [{ von: its hinge, bis, w, u: where it points, seite, z }], a?, b?, m?: the gap, metres along the line }]
//        L: the lines of the property [{ d, P: BAULINIE.zug, Z: BAULINIE.sorte, k: BAULINIE.saat }], H: as BAULINIE.netz gets it (H.beete: beds of the draft, outlines)
//   BAULINIETOR.baue(N, g, Z, k, hoehe, alter)   its posts and leaves into the bag N (bau_netz.js)
//   BAULINIETOR.plan(g) → [[hinge, end, points of the arc it swings along …] …] a leaf each, for a plan from above
import { GBLINIE } from '../../gbau/gb_linie.js';
import { BAULUECKE } from './bau_luecke.js';
import { BAUNETZ } from './bau_netz.js';
export const BAULINIETOR = (() => {
  const { farbe, mal } = BAUNETZ,
    { max, min, hypot, abs, cos, sin, atan2, round, PI } = Math,
    GRUEN = farbe('#2b4429'),
    LACK = ['#33383b', '#24432f', '#33383b', '#4a4f52'].map(farbe); // (as the mesh panels: anthracite, moss green)
  // what stands beside it → its post and its leaf; a hedge and a wall have a plain one, of wood or of steel
  const MACHART = {
      maschendraht: ['rohr', 'maschendraht'],
      matte: ['stahl', 'matte'],
      gitter: ['stahl', 'gitter'],
      lattenzaun: ['kant', 'lattenzaun'],
      bretter: ['kant', 'bretter'],
      sichtschutz: ['kant', 'sichtschutz'],
      kastanie: ['rinde', 'kastanie'],
      jaegerzaun: ['rund', 'jaegerzaun'],
      koppelzaun: ['rund', 'koppelzaun'],
      weide: ['rinde', 'koppelzaun'],
      weidenzaun: ['rinde', 'weidenzaun'],
    },
    SCHLICHT = [
      ['kant', 'lattenzaun'],
      ['stahl', 'staebe'],
    ],
    HALB = { rohr: 0.03, stahl: 0.04, kant: 0.055, rund: 0.055, rinde: 0.045 }, // half a post's thickness (a drive's: 1.5 cm more)
    RANG = { zaun: 3, mauer: 2, hecke: 1 }, // one passage, one gate: whose it is
    HOCH = { zaun: 0.45, mauer: 0.6, hecke: 0.7 }, // m: what is lower is an edging
    BAND = 0.035, // from the post to the middle of the leaf: its hinge
    LICHT = [0.8, 6.2], // m: what is narrower or wider has no gate
    ZWEI = 1.65, // m: from here on two leaves
    AUF = [88, 80, 72, 64], // degrees: how far a leaf may stand open
    HEBT = 0.42; // m: so much higher than its post's foot it may hang for the ground behind it
  const art = (l, fahrt) => {
    const [pfosten, blatt] = l.d.typ === 'zaun' ? MACHART[l.Z.form || l.Z.teil] : SCHLICHT[l.k % 2];
    return { pfosten, blatt, halb: HALB[pfosten] + (fahrt ? 0.015 : 0) };
  };
  // a fence's is as high as the fence, in a hedge or a wall it looks a little lower
  const hochVon = l => (l.d.typ === 'zaun' ? l.Z.hoehe - 0.06 : max(0.85, min(l.Z.hoehe - 0.1, 1.2)));

  // ---------------------------------------------------------------- plane geometry ----------------------------------------------------------------
  const strecke = (a, b) => hypot(b[0] - a[0], b[1] - a[1]),
    mitte = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    plus = (a, u, m) => [a[0] + u[0] * m, a[1] + u[1] * m];
  function drin(F, [x, y]) {
    let c = false;
    for (let i = 0, j = F.length - 1; i < F.length; j = i++)
      if (F[i][1] > y !== F[j][1] > y && x < ((F[j][0] - F[i][0]) * (y - F[i][1])) / (F[j][1] - F[i][1]) + F[i][0])
        c = !c;
    return c;
  }
  // the way from a point to a line: [metres, direction of the piece it is nearest to]
  function weite(P, [x, y]) {
    let best = [Infinity, [1, 0]];
    for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]],
        l = strecke(a, b) || 1e-9,
        u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        s = max(0, min(l, (x - a[0]) * u[0] + (y - a[1]) * u[1])),
        d = hypot(a[0] + u[0] * s - x, a[1] + u[1] * s - y);
      if (d < best[0]) best = [d, u];
    }
    return best;
  }
  const rund = F => [...F, F[0]];
  // (of all that lies about the garden only what a leaf could reach from here)
  const REICHT = 14;
  const beim = (F, M) => [0, 1].every(i => F.some(q => q[i] > M[i] - REICHT) && F.some(q => q[i] < M[i] + REICHT));
  // inside what stands along a line, r to either side (beside its ends one is out of it)
  const imLauf = (P, [x, y], r) =>
    P.some((b, i) => {
      const a = P[i - 1],
        l = a && strecke(a, b);
      if (!l) return false;
      const [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        s = (x - a[0]) * dx + (y - a[1]) * dy;
      return s > 0 && s < l && abs((x - a[0]) * dy - (y - a[1]) * dx) < r;
    });
  function auf(P, s) {
    let i = 1;
    for (; i < P.length - 1 && s > strecke(P[i - 1], P[i]); i++) s -= strecke(P[i - 1], P[i]);
    const l = strecke(P[i - 1], P[i]) || 1e-9;
    return [0, 1].map(c => P[i - 1][c] + ((P[i][c] - P[i - 1][c]) * s) / l);
  }
  const lang = P => P.reduce((s, q, i) => s + (i ? strecke(P[i - 1], q) : 0), 0);

  // ---------------------------------------------------------------- where ----------------------------------------------------------------
  // along the border of the property, not across it
  const amRand = (G, M, t) => {
    const [d, u] = weite(rund(G), M);
    return d < 1.4 && abs(u[0] * t[0] + u[1] * t[1]) > 0.7;
  };
  // the gaps of a line
  function luecken(l, H, G) {
    const g = lang(l.P);
    return BAULUECKE.offen(l.P, l.d, H).flatMap(([a0, b0, was]) => {
      if (was.has('haus') || was.has('wasser') || !['tor', 'ankunft', 'weg', 'zufahrt'].some(w => was.has(w)))
        return [];
      let [a, b] = [max(0, a0), min(g, b0)];
      // (beside a way a hedge keeps its leaves a forearm away: the post does that now)
      const eng =
        l.d.typ === 'hecke' && (was.has('weg') || was.has('zufahrt')) ? max(0, min(0.2, (b - a - 1.2) / 2)) : 0;
      [a, b] = [a + eng, b - eng];
      if (b - a < LICHT[0]) return [];
      const [p, q] = [auf(l.P, a), auf(l.P, b)],
        w = strecke(p, q) || 1e-9,
        t = [(q[0] - p[0]) / w, (q[1] - p[1]) / w];
      if (!was.has('tor') && !amRand(G, mitte(p, q), t)) return [];
      return [{ l, art: was.has('zufahrt') ? 'zufahrt' : 'tor', p, q, t, a, b, m: (a + b) / 2 }];
    });
  }
  // … and the one between the ends of two lines, where the visitor comes in: eigen is one of them
  function zwischen(L, eigen, ort, G, H) {
    const E = L.flatMap(l => {
      const S = BAULUECKE.stuecke(l.P, l.d, H),
        [a, b] = [S[0] && S[0][0], S.length && S[S.length - 1][S[S.length - 1].length - 1]];
      return !a || strecke(a, b) < 0.15 ? [] : [{ l, p: a, ende: 0 }, { l, p: b, ende: 1 }]; // prettier-ignore
    });
    let best = null;
    E.forEach((e, i) => {
      for (const f of E.slice(i + 1)) {
        const w = strecke(e.p, f.p);
        if (e.l === f.l || w < LICHT[0] + 0.1 || w > 3.6 || (best && w >= best.w)) continue;
        const t = [(f.p[0] - e.p[0]) / w, (f.p[1] - e.p[1]) / w],
          s = (ort[0] - e.p[0]) * t[0] + (ort[1] - e.p[1]) * t[1],
          quer = abs((ort[0] - e.p[0]) * t[1] - (ort[1] - e.p[1]) * t[0]);
        if (s < 0.3 || s > w - 0.3 || quer > 1.3 || !amRand(G, mitte(e.p, f.p), t)) continue;
        // it is the work of the one that stands for more; drawn on in that line's own direction, so that its fair side stays on the same side
        const [v, o] = RANG[f.l.d.typ] > RANG[e.l.d.typ] ? [f, e] : [e, f],
          [p, q] = v.ende ? [v.p, o.p] : [o.p, v.p];
        best = { w, l: v.l, art: 'tor', p, q, t: [(q[0] - p[0]) / w, (q[1] - p[1]) / w] };
      }
    });
    return best && best.l === eigen ? [best] : [];
  }

  // ---------------------------------------------------------------- how its leaves hang ----------------------------------------------------------------
  // what a leaf must not stand in → how bad that is (Infinity: not at all there)
  function hindernisse(M, L, H, G) {
    const B = ((H.paket && H.paket.bestand) || []).filter(d => beim(d.grundriss || d.umriss || d.linie || [[d.x, d.y]], M)), // prettier-ignore
      beete = [...B.filter(d => d.typ === 'flaeche' && d.umriss && /beet|blume|stauden|gem[uü]/.test(d.art || '')).map(d => d.umriss), ...(H.beete || []).filter(F => beim(F, M))], // prettier-ignore
      wege = [...B.filter(d => d.typ === 'weg' && d.linie), ...(H.wege || []).filter(w => beim(w.linie, M))],
      steht = L.map(o => ({ o, r: o.d.typ === 'zaun' ? 0.08 : o.Z.breite / 2, S: BAULUECKE.stuecke(o.P, o.d, H) })),
      // along the leaf, from a hand behind its hinge to its end
      auf = (f, tu) => [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].some(s => tu(plus(f.von, f.u, f.w * s), s));
    return (f, l) => {
      if (auf(f, q => !drin(G, q))) return Infinity;
      let schlecht = 0;
      for (const d of B) {
        if (d.typ === 'haus' && d.grundriss && auf(f, q => drin(d.grundriss, q) || weite(rund(d.grundriss), q)[0] < 0.06)) return Infinity; // prettier-ignore
        if (d.typ === 'wasser' && d.umriss && auf(f, q => drin(d.umriss, q))) return Infinity;
        if (d.typ === 'baum' || d.typ === 'strauch') {
          // (close beside a trunk there is room for it, but it hangs better on the other post)
          const r = d.typ === 'baum' ? 0.3 : min(0.9, (d.krone || 1) / 2) + 0.05;
          let nah = Infinity;
          auf(f, q => void (nah = min(nah, strecke(q, [d.x, d.y]))));
          if (nah < r) return Infinity;
          schlecht += max(0, 0.6 - (nah - r) * 0.7);
        }
      }
      // (its own line only where that turns a corner right beside it)
      for (const { o, r, S } of steht) if (auf(f, (q, s) => (o !== l || f.w * s > r + 0.1) && S.some(P => imLauf(P, q, r)))) return Infinity; // prettier-ignore
      // (over the edge of a bed is no harm)
      for (const F of beete) if (auf(f, q => drin(F, q) && weite(rund(F), q)[0] > 0.07)) schlecht += 2;
      // nor over the way, where that bends behind the gate
      for (const w of wege) if (auf(f, q => weite(w.linie, q)[0] < (w.breite || 1.2) / 2 - 0.15)) schlecht += 1;
      return schlecht;
    };
  }
  function haenge(c, L, H, G, stoert) {
    const { l, p, q, t } = c,
      A = art(l, c.art === 'zufahrt'),
      rp = A.halb + BAND,
      n = [-t[1], t[0]],
      M = mitte(p, q);
    // in a hedge or a wall the posts stand in the gap, in a fence they are its last ones
    const ein = l.d.typ === 'zaun' ? 0 : A.halb,
      P = plus(p, t, ein),
      Q = plus(q, t, -ein),
      w = strecke(P, Q),
      licht = w - 2 * A.halb,
      hoch = hochVon(l);
    if (licht < LICHT[0] || licht > LICHT[1]) return null;
    const zwei = licht > ZWEI,
      b = zwei ? w / 2 - rp - 0.006 : w - rp - A.halb - 0.012,
      seiten = [1, -1].filter(s => drin(G, plus(M, n, s * 0.6))),
      // a leaf hung on the post at the line's nearer (+1) or farther end, turned into the garden
      blatt = (seite, s, grad) => {
        const g = (grad * PI) / 180,
          u = [0, 1].map(k => seite * cos(g) * t[k] + s * sin(g) * n[k]),
          von = plus(seite > 0 ? P : Q, t, seite * rp);
        return { von, u, w: b, seite, bis: plus(von, u, b) };
      };
    let best = null;
    for (const s of seiten.length ? seiten : [1, -1]) {
      const wahl = [1, -1].map(seite => {
        let W = null;
        AUF.forEach((grad, i) => {
          const f = blatt(seite, s, grad),
            boden = H.hoehe(...f.von);
          // the ground it swings over, from shut to open
          f.z = 0.05;
          for (const teil of [0, 0.25, 0.5, 0.75, 1])
            for (const weit of [0.35, 0.7, 1]) {
              const r = blatt(seite, s, grad * teil);
              f.z = max(f.z, H.hoehe(...plus(r.von, r.u, b * weit)) - boden + 0.05);
            }
          const wie = f.z > HEBT ? Infinity : stoert(f, l) + i * 0.5 + max(0, f.z - 0.12) * 4;
          if (!W || wie < W.wie) W = { wie, f };
        });
        return W;
      });
      const [wie, F] = zwei
        ? [max(wahl[0].wie, wahl[1].wie), wahl.map(x => x.f)]
        : wahl[0].wie <= wahl[1].wie
          ? [wahl[0].wie, [wahl[0].f]]
          : [wahl[1].wie, [wahl[1].f]];
      if (wie < (best ? best.wie : Infinity)) best = { wie, F };
    }
    if (!best) return null;
    return { id: l.d.id, art: c.art, a: c.a, b: c.b, m: c.m, p: P, q: Q, t, n, licht, hoch, fluegel: best.F, l };
  }

  // (asked line by line, whenever the draft changes: only what stands near is looked at)
  function finde(L0, H, id) {
    const G = H.paket && H.paket.grenze,
      l = L0.find(q => q.d.id === id);
    if (!G || G.length < 3 || !l || l.Z.hoehe < HOCH[l.d.typ]) return [];
    const L = L0.filter(q => q.Z.hoehe >= HOCH[q.d.typ]),
      bei = (M, r) => L.filter(q => q === l || weite(q.P, M)[0] < r),
      E = luecken(l, H, G),
      enden = [l.P[0], l.P[l.P.length - 1]],
      Z = (H.oeffnungen || []).flatMap(ort =>
        enden.some(q => strecke(q, ort) < 3.8) ? zwischen(bei(ort, 3.8), l, ort, G, H) : []
      );
    // one passage, one gate: the fence before the wall, the wall before the hedge; of two alike the one nearer to the border
    const rang = c => RANG[c.l.d.typ] * 10 - weite(rund(G), mitte(c.p, c.q))[0];
    return [...E, ...Z].flatMap(c => {
      const M = mitte(c.p, c.q),
        nah = bei(M, 3.2),
        stoert = hindernisse(M, nah, H, G),
        g = haenge(c, nah, H, G, stoert);
      if (!g) return [];
      const neben = nah.filter(q => q !== l).flatMap(q => luecken(q, H, G));
      for (const o of neben) {
        if (rang(o) < rang(c) || (rang(o) === rang(c) && o.l.d.id > id)) continue;
        const v = mitte(o.p, o.q),
          [dx, dy] = [v[0] - M[0], v[1] - M[1]];
        if (abs(dx * g.t[0] + dy * g.t[1]) < (strecke(c.p, c.q) + strecke(o.p, o.q)) / 2 && abs(dx * g.n[0] + dy * g.n[1]) < 2.2 && haenge(o, nah, H, G, stoert)) return []; // prettier-ignore
      }
      return [g];
    });
  }

  // ---------------------------------------------------------------- what one sees ----------------------------------------------------------------
  // a piece made in the leaf's own frame (x from its hinge, y to its left, z up) set where the leaf hangs
  function setze(N, stoff, T, f, z, ton) {
    const t = N.teil(stoff),
      k = t.pos.length / 3,
      [ux, uy] = f.u;
    for (let i = 0; i < T.pos.length; i += 3) {
      const [x, y, h] = [T.pos[i], T.pos[i + 1], T.pos[i + 2]],
        [a, b, c] = [T.nor[i], T.nor[i + 1], T.nor[i + 2]];
      t.pos.push(f.von[0] + ux * x - uy * y, f.von[1] + uy * x + ux * y, z + h);
      t.nor.push(ux * a - uy * b, uy * a + ux * b, c);
      t.col.push(T.col[i] * ton[0], T.col[i + 1] * ton[1], T.col[i + 2] * ton[2]);
    }
    for (const v of T.uv) t.uv.push(v);
    for (const i of T.idx) t.idx.push(k + i);
  }
  // (a net of the planner's own makers lies in three's axes: x, up, −y)
  const ausMacher = M => ({
    pos: M.p.map((v, i) => (i % 3 === 0 ? v : i % 3 === 1 ? -M.p[i + 1] : M.p[i - 1])),
    nor: M.n.map((v, i) => (i % 3 === 0 ? v : i % 3 === 1 ? -M.n[i + 1] : M.n[i - 1])),
    uv: M.t,
    col: M.c,
    idx: M.p.length ? Array.from({ length: M.p.length / 3 }, (_, i) => i) : [],
  });
  const WEISS = [1, 1, 1],
    STOFF = { ln_holz: ['linie-holz', WEISS], ln_rinde: ['linie-rinde', WEISS], zaunpf: ['linie-stahl', GRUEN], maschen: ['linie-maschen', GRUEN] }; // prettier-ignore

  // leaves the shared makers do not have, in the frame of the leaf; r: 1, or −1 for the second of a pair (its fair side is the other one)
  const EIGEN = {
    // a frame of square tube round a welded mesh, as the panels beside it
    matte(B, w, h, f, r) {
      rahmen(B, w, h, 0.02, f);
      B.viereck('linie-matte', [0.03, 0, 0.03], [w - 0.03, 0, 0.03], [w - 0.03, 0, h - 0.03], [0.03, 0, h - 0.03], { farbe: f, uv: [[0, 0], [w, 0], [w, h], [0, h]] }); // prettier-ignore
      griff(B, w, h, f, r);
    },
    // wrought iron: two flat rails, bars with their points above
    gitter: (B, w, h, f, r) => stangen(B, w, h, f, r, true),
    // plain upright bars in a frame
    staebe: (B, w, h, f, r) => stangen(B, w, h, f, r, false),
  };
  const kiste = (B, x0, x1, y, d, z0, z1, f) => B.kasten('linie-stahl', [(x0 + x1) / 2, y, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, d, 0], [0, 0, (z1 - z0) / 2], { farbe: f }); // prettier-ignore
  function rahmen(B, w, h, r, f, oben = h) {
    for (const x of [0, w - 2 * r]) kiste(B, x, x + 2 * r, 0, r, 0, oben, f);
    for (const z of [0.02, oben - 2 * r]) kiste(B, 2 * r, w - 2 * r, 0, r * 0.8, z, z + 2 * r, f);
  }
  function griff(B, w, h, f, r) {
    const z = h * 0.56;
    kiste(B, w - 0.075, w - 0.01, 0, 0.026, z - 0.07, z + 0.07, mal(f, 0.8));
    for (const y of [1, -1]) kiste(B, w - 0.15, w - 0.03, y * 0.045 * r, 0.008, z + 0.02, z + 0.036, mal(f, 1.5));
  }
  function stangen(B, w, h, f, r, spitzen) {
    const oben = spitzen ? h - 0.1 : h;
    rahmen(B, w, h, 0.017, f, oben);
    if (spitzen) kiste(B, 0.034, w - 0.034, 0, 0.007, oben - 0.16, oben - 0.13, f);
    const m = max(2, round((w - 0.034) / 0.115));
    for (let i = 1; i < m; i++) {
      const x = 0.017 + ((w - 0.034) * i) / m,
        e = 0.0065,
        z1 = spitzen ? h - 0.05 : oben - 0.03;
      const E = [[e, e], [-e, e], [-e, -e], [e, -e]].map(([a, c]) => [x + a, c]); // prettier-ignore
      E.forEach((a, j) => {
        const c = E[(j + 1) % 4];
        B.viereck('linie-stahl', [...a, 0.05], [...c, 0.05], [...c, z1], [...a, z1], { farbe: f });
        if (spitzen) B.dreieck('linie-stahl', [...a, z1], [...c, z1], [x, 0, h + 0.02], { farbe: f });
      });
    }
    griff(B, w, oben, f, r);
  }
  // boards side by side on two rails and a brace
  function brettertor(w, h, alter, seite, k) {
    const M = GBLINIE.netz(),
      T = GBLINIE.ton,
      at = u => (seite > 0 ? { x: u, y: 0, tx: 1, ty: 0, nx: 0, ny: 1, s: u } : { x: w - u, y: 0, tx: -1, ty: 0, nx: 0, ny: -1, s: u }), // prettier-ignore
      band = (u0, z0, u1, z1, i) => {
        const [A, B] = [at(seite > 0 ? u0 : w - u0), at(seite > 0 ? u1 : w - u1)];
        GBLINIE.riegel(M, [A.x, 0, z0], [B.x, 0, z1], k + i, { b: 0.034, h: 0.075, ton: mal(T(k + i, alter), 0.9) });
      },
      n = max(4, round(w / 0.125));
    band(0.01, 0.19, w - 0.01, 0.19, 1);
    band(0.01, h - 0.2, w - 0.01, h - 0.2, 2);
    band(0.06, 0.24, w - 0.06, h - 0.25, 3);
    for (let i = 0; i < n; i++)
      GBLINIE.latte(M, at(((i + 0.5) * w) / n), (w / n) * 0.92, 0.02, h + 0.006 * sin(i * 7.1 + k), [[(w / n) * 0.46, 0.006], [(-w / n) * 0.46, 0.006]], k + 20 + i, { weit: 0.018, ton: T(k + 20 + i, alter), z0: 0, schief: 0.003 }); // prettier-ignore
    return M;
  }

  const HOLZ = ['grau', 'grau', 'neu', 'moos'];
  function baue(N, g, Z, k, hoehe, alter = HOLZ[k % 4]) {
    const fahrt = g.art === 'zufahrt',
      { pfosten, blatt, halb } = art(g.l, fahrt),
      stahl = blatt === 'gitter' ? farbe(k % 3 ? '#1c1e1f' : '#23382c') : LACK[(blatt === 'matte' ? k : k >> 1) % 4];
    // the posts: stronger than those of the fence and a hand higher than the leaf
    const ober = max(...g.fluegel.map(f => f.z + g.hoch)) + (pfosten === 'rohr' ? 0.07 : 0.1);
    [g.p, g.q].forEach((c, i) => {
      const grund = hoehe(...c),
        q = { x: c[0], y: c[1], tx: g.t[0], ty: g.t[1], nx: g.n[0], ny: g.n[1], s: i * 3 },
        // (wooden ones stand behind the pales, as their neighbours do)
        weit = ['lattenzaun', 'bretter', 'kastanie', 'jaegerzaun', 'koppelzaun'].includes(Z.form || Z.teil) && g.l.d.typ === 'zaun' ? -halb - 0.012 : 0; // prettier-ignore
      if (pfosten === 'stahl') {
        const s = (r, z0, z1, f) => N.kasten('linie-stahl', [c[0], c[1], grund + (z0 + z1) / 2], [q.tx * r, q.ty * r, 0], [q.nx * r, q.ny * r, 0], [0, 0, (z1 - z0) / 2], { farbe: f }); // prettier-ignore
        s(halb, -0.25, ober, stahl);
        s(halb + 0.007, ober, ober + 0.014, stahl);
        return;
      }
      if (pfosten === 'rohr') {
        N.rohr('linie-stahl', [[...c, grund - 0.25], [...c, grund + ober]], halb, { n: 10, farbe: GRUEN }); // prettier-ignore
        N.rohr('linie-stahl', [[...c, grund + ober], [...c, grund + ober + 0.014]], halb + 0.004, { n: 10, zu: true, farbe: GRUEN }); // prettier-ignore
        return;
      }
      const M = GBLINIE.netz();
      if (pfosten === 'kant')
        GBLINIE.scheit(M, q, [[-halb, -halb], [halb, -halb], [halb, halb], [-halb, halb]], ober, k + i * 9, { ton: mal(GBLINIE.ton(k + i * 9, alter), 0.92), weit, krumm: 0.002, dreh: 0.02, schief: 0.004, z0: -0.25, kopf: (a, e) => (halb - e) * 0.32 }); // prettier-ignore
      else
        GBLINIE.rundpfosten(M, q, ober, halb, k + i * 9, pfosten === 'rund' ? { weit, alter, schief: 0.008, schraeg: 0.35, n: 10, ton: mal(GBLINIE.ton(k + i * 3, alter), 0.9) } : { weit, schief: 0.01, n: 9, ton: [0.66, 0.56, 0.58], um: 1.7, lang: 1.4 }); // prettier-ignore
      const T = ausMacher(M);
      setze(N, pfosten === 'rinde' ? 'linie-rinde' : 'linie-holz', T, { von: [0, 0], u: [1, 0] }, grund, WEISS);
    });
    for (const f of g.fluegel) {
      // (the round uprights of two kinds reach a hand below their leaf)
      const tief = blatt === 'koppelzaun' || blatt === 'weidenzaun' ? 0.05 : 0,
        z = hoehe(...f.von) + f.z + tief;
      if (EIGEN[blatt]) {
        const B = BAUNETZ.neu();
        EIGEN[blatt](B, f.w, g.hoch, stahl, f.seite);
        for (const [s, T] of B.teile) setze(N, s, T, f, z, WEISS);
      } else if (blatt === 'bretter')
        setze(N, 'linie-holz', ausMacher(brettertor(f.w, g.hoch, alter, f.seite, k)), f, z, WEISS); // prettier-ignore
      else
        for (const { m, N: M } of GBLINIE.torblatt(
          { w: f.w, z0: tief, z1: g.hoch, ln: { zaun: blatt, alter } },
          f.seite
        ))
          if (STOFF[m]) setze(N, STOFF[m][0], ausMacher(M), f, z, STOFF[m][1]);
    }
    return N;
  }
  // as a garden plan draws it: for each leaf its hinge, its end, and the arc that end swings along until it is shut
  const plan = g =>
    g.fluegel.map(f => {
      const zu = g.t.map(v => v * f.seite),
        weit = atan2(f.u[0] * zu[1] - f.u[1] * zu[0], f.u[0] * zu[0] + f.u[1] * zu[1]);
      return [
        f.von,
        f.bis,
        ...[1, 2, 3, 4, 5, 6].map(i => {
          const [c, s] = [cos((weit * i) / 6), sin((weit * i) / 6)];
          return plus(f.von, [f.u[0] * c - f.u[1] * s, f.u[0] * s + f.u[1] * c], f.w);
        }),
      ];
    });

  return { finde, baue, plan, art, MACHART };
})();
