// ===================== natur-gaeste 1c: the moments of a party (GBGAPROG, pure) =====================
// What everybody does together, as real guests do: a toast, „Hoch soll sie leben“ with a cake and candles, a speech, the picture of them all, dancing, the conga through the
// garden, Wikingerschach, hitting the pot blindfolded, a treasure hunt over the places of the garden, songs at the fire, the film on the sheet, putting up the tents and
// going to sleep in them, a walk round – led by one of them or by oneself –, a shower that sends them all under a roof. A moment calls the guests, waits until they are there,
// runs, and lets them go. If the garden has no room for it, it says why: that is one of the findings.
//   GBGAPROG.mache(F, api, id, o) → M { id, name, phase: 'kommt' | 'los' | 'aus', u: seconds in it, L: [who], … what gg/gg_gaeste_*.js draw } or { grund }
//     M.takt(dt) one step, M.schluss() stop it; api: the hands of gb_gaeste_rein.js
import { GBGANETZ as NZ } from './gb_gaeste_netz.js';
export const GBGAPROG = (() => {
  const { RAD, clamp, azVon, nahe, pfad, platz } = NZ;
  const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // ---------------------------------------------------------------- calling, standing ----------------------------------------------------------------
  // who can be called: here, said hello, not on something that must be finished, not about to go
  const frei = (F, api, o = {}) =>
    F.G.filter(
      a =>
        api.da(a) &&
        a.begruesst &&
        !(a.tun && a.tun.wichtig) &&
        !(a.tun && a.tun.S && a.zust === 'wartet' && a.tun.S.L[0] === a.i) &&
        !a.dann &&
        F.min < a.heim - 6 &&
        (o.grill || a.zust !== 'grillt') &&
        (!o.nur || o.nur(a))
    );
  function hol(M, api, a, ziel, mehr = {}) {
    if (!ziel) return false;
    M.L.push(a.i);
    a.dann = Object.assign({ art: 'moment', M, ziel, dauer: 1e9, wichtig: true }, mehr);
    return true;
  }
  // people to places, the nearest pairs first
  function verteile(M, api, L, P, mehr) {
    const A = L.slice(),
      Q = P.map((p, i) => [p, i]);
    while (A.length && Q.length) {
      let b = null;
      for (const a of A)
        for (const q of Q) {
          const d = weit([a.x, a.y], q[0]);
          if (!b || d < b[0]) b = [d, a, q];
        }
      A.splice(A.indexOf(b[1]), 1);
      Q.splice(Q.indexOf(b[2]), 1);
      hol(M, api, b[1], b[2][0], mehr ? mehr(b[1], b[2][1]) : {});
    }
    return A;
  }
  const offen = (N, p) => {
    const c = N.zelle(p[0], p[1]);
    return c >= 0 && !!N.gut[c];
  };
  // n places on a circle or a piece of one (compass degrees), 58 cm and more apart
  function ring(N, x, y, r, n, von = 0, bis = 360) {
    const L = [],
      ganz = bis - von >= 359;
    for (let i = 0; i < n; i++) {
      const w = (von + ((bis - von) * (ganz ? i : i + 0.5)) / n) * RAD;
      for (const e of [0, 0.3, -0.25, 0.6, 0.9]) {
        const p = [x + Math.sin(w) * (r + e), y + Math.cos(w) * (r + e)];
        if (offen(N, p) && L.every(q => weit(q, p) > 0.52)) {
          L.push(p);
          break;
        }
      }
    }
    return L;
  }
  // a round place of radius r near a point
  function rund(api, r, bei, max = 16) {
    const { N, P0 } = api,
      q = platz(N, bei, 2 * r + 0.3, 2 * r + 0.3, { az: [90, 45], max, weg: true, meide: api.F.tisch ? [[api.F.tisch.x, api.F.tisch.y, 1.1 + r]] : [] }); // prettier-ignore
    return q || (P0.tanz && P0.tanz.r >= r - 0.3 ? { x: P0.tanz.x, y: P0.tanz.y } : null);
  }
  // not now, perhaps in a few minutes
  const warte = grund => ({ warten: true, grund });
  const da = (M, a) => !!a.tun && a.tun.M === M && (a.zust === 'moment' || a.zust === 'sitzt');
  const leute = (M, F) => M.L.map(i => F.G[i]);
  const hier = (M, F) => leute(M, F).filter(a => da(M, a));
  const alle = (M, F, api, p, wer) => {
    for (const a of wer || hier(M, F)) api.pose(a, p);
  };
  const mitteVon = F => (F.P0.mi ? F.P0.mi : F.tisch ? [F.tisch.x, F.tisch.y] : F.N.W.zugang[F.N.W.zugang.length - 1]);
  // somebody walks to a place of his own while the moment runs
  function hin(api, a, p, v = 1) {
    const l = weit([a.x, a.y], p);
    if (l < 0.06) {
      a.v = 0;
      return true;
    }
    const s = Math.min(l, v * api.dt),
      x = a.x + ((p[0] - a.x) / l) * s,
      y = a.y + ((p[1] - a.y) / l) * s;
    if (!api.geht(a, x, y)) {
      a.v = 0;
      return l < 0.5;
    }
    a.az += NZ.dreh(a.az, azVon(p[0] - a.x || 1e-9, p[1] - a.y)) * Math.min(1, api.dt * 9);
    a.x = x;
    a.y = y;
    a.v = v;
    return false;
  }
  // a small step to the side, looking on to where he looks
  function schieb(api, a, p) {
    const l = weit([a.x, a.y], p),
      s = Math.min(l, 0.55 * api.dt),
      x = a.x + ((p[0] - a.x) / (l || 1)) * s,
      y = a.y + ((p[1] - a.y) / (l || 1)) * s;
    a.v = 0;
    if (l < 0.03 || !api.geht(a, x, y)) return l < 0.03;
    a.x = x;
    a.y = y;
    a.v = 0.3;
    return false;
  }
  // the rows of the picture close up, l metres from one to the next: whoever is there, from left to right as they stand, two by two arm in arm
  function ruecken(M, F, api, l) {
    const [x, y] = M.platz(0, 0),
      [qx, qy] = M.platz(1, 0),
      s = a => (a.x - x) * (qx - x) + (a.y - y) * (qy - y);
    for (const kniet of [false, true]) {
      const R = hier(M, F).filter(a => a.i !== M.knipst && !!a.tun.kniet === kniet).sort((a, b) => s(a) - s(b)); // prettier-ignore
      R.forEach((a, i) => {
        const p = M.platz((i - (R.length - 1) / 2) * (kniet ? l + 0.1 : l), kniet ? -1.3 : -2.1),
          b = R[i % 2 ? i - 1 : i + 1];
        a.tun.eng = offen(api.N, p) ? p : null;
        a.tun.um = kniet || a.kind || !b || b.kind ? null : i % 2 ? 'Left' : 'Right';
      });
    }
  }
  // a smooth line through points, only as smooth as the closed ground lets it
  function glatt(N, P) {
    let L = P;
    for (let k = 0; k < 2; k++) {
      const Q = [L[0]];
      for (let i = 0; i + 1 < L.length; i++) {
        const a = L[i],
          b = L[i + 1],
          l = weit(a, b),
          t = Math.min(0.25, 0.9 / Math.max(l, 1e-6));
        Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [b[0] - (b[0] - a[0]) * t, b[1] - (b[1] - a[1]) * t]); // prettier-ignore
      }
      Q.push(L[L.length - 1]);
      let gut = true;
      for (let i = 0; i + 1 < Q.length && gut; i++) gut = NZ.gerade(N, Q[i], Q[i + 1]);
      if (!gut) break;
      L = Q;
    }
    return L;
  }
  // the line a bit to its right, where the ground lets it: whoever comes back the same way has room beside those still going
  function rechts(N, P, d) {
    const Q = [];
    P.forEach((p, i) => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(P.length - 1, i + 1)],
        v = (u, w) => {
          const l = weit(u, w) || 1;
          return [(w[1] - u[1]) / l, -(w[0] - u[0]) / l];
        },
        e = i ? v(a, p) : v(p, b),
        f = i < P.length - 1 ? v(p, b) : e,
        L = e[0] * f[0] + e[1] * f[1] < -0.3 ? [e, f] : [[(e[0] + f[0]) / 2, (e[1] + f[1]) / 2]];
      for (const m of L) {
        const q = [p[0] + m[0] * d, p[1] + m[1] * d],
          vor = Q[Q.length - 1];
        Q.push(offen(N, q) && (!vor || NZ.gerade(N, vor, q)) ? q : p);
      }
    });
    return Q;
  }
  // a chain l metres long must not run into itself: where the line comes back to itself too soon the loop is left out
  function ohneSchleifen(P, l) {
    const S = lang(P),
      G = S[S.length - 1],
      st = 0.25;
    let Q = [];
    for (let s = 0; s <= G; s += st) Q.push(aufLinie(P, S, s).slice(0, 2));
    const m = Math.ceil(l / st) + 1,
      ab = Math.ceil(1 / st);
    // (what is left out brings others near each other: again until nothing changes)
    for (let k = 0, neu = true; neu && k < 60; k++) {
      neu = false;
      for (let i = 0; i < Q.length; i++)
        for (let j = Math.min(Q.length - 1, i + m); j >= i + ab; j--)
          if (weit(Q[i], Q[j]) < 0.5) {
            Q.splice(i + 1, j - i - 1);
            neu = true;
            break;
          }
    }
    return Q.length > 1 ? Q : P;
  }
  const lang = P => {
    const S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + weit(P[i], P[i - 1]));
    return S;
  };
  function aufLinie(P, S, s) {
    let i = 1;
    while (i < P.length - 1 && S[i] < s) i++;
    const l = S[i] - S[i - 1] || 1e-6,
      t = clamp((s - S[i - 1]) / l, 0, 1),
      a = P[i - 1],
      b = P[i];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, azVon(b[0] - a[0] || 1e-9, b[1] - a[1])];
  }
  // places worth going to, one after the other, never far from the last
  function tour(api, n, o = {}) {
    const { F, N } = api,
      Q = N.orte.filter(q => !o.ok || o.ok(q)),
      L = [];
    let p = mitteVon(F);
    while (L.length < n && Q.length) {
      Q.sort((a, b) => weit([a.x, a.y], p) - weit([b.x, b.y], p));
      const q = Q.splice(o.weit ? Math.min(Q.length - 1, Math.floor(api.R() * 2)) : 0, 1)[0];
      if (!q) break;
      L.push(q);
      p = [q.x, q.y];
    }
    return L;
  }
  // ---------------------------------------------------------------- the moments ----------------------------------------------------------------
  const DEF = {
    // ---- glasses together
    anstossen: {
      name: 'Anstoßen',
      dauer: 11,
      an(M, F, api) {
        const L = frei(F, api, { grill: F.kohle.zust !== 'kalt' });
        if (L.length < 2) return warte('Dafür sind noch zu wenige da.');
        const r = Math.max(0.62, (L.length * 0.62) / 6.283),
          c = rund(api, r + 0.35, mitteVon(F));
        if (!c) return 'Für einen Kreis mit allen ist nirgends Platz.';
        M.ort = { x: c.x, y: c.y, r };
        verteile(M, api, L, ring(api.N, c.x, c.y, r, L.length));
      },
      los(M, F, api) {
        const L = hier(M, F);
        for (const a of L) {
          a.teller = null;
          a.glas = api.getraenk(a);
        }
        M.redner = L.slice().sort((a, b) => b.alter - a.alter)[0];
        if (M.redner) api.wort(M.redner, F.art === 'wein' ? 'flasche' : 'prost');
      },
      takt(M, F, api, u) {
        const p = u < 2 ? 'glas' : u < 4.4 ? 'prost' : u < 7.2 ? 'trinkt' : 'lacht';
        alle(M, F, api, p);
        if (api.jetzt(M, 2.9)) for (let i = 0; i < Math.min(5, M.L.length); i++) F.E.push({ art: 'klirren', x: M.ort.x, y: M.ort.y, g: 'f' }); // prettier-ignore
        if (api.jetzt(M, 7.4)) api.lachen(hier(M, F), 2);
      },
    },
    // ---- before anything cooks: two or three stand at the table and cut
    schnippeln: {
      name: 'Gemüse schneiden',
      dauer: 32,
      an(M, F, api) {
        const T = F.P0.tisch;
        if (!T) return 'Zum Schneiden fehlt ein Tisch.';
        const L = frei(F, api, { nur: a => !a.kind });
        if (!L.length) return warte('Zum Schneiden ist noch niemand frei.');
        const a = T.az * RAD,
          ort = (u, v) => [T.x + u * Math.sin(a) - v * Math.cos(a), T.y + u * Math.cos(a) + v * Math.sin(a)],
          Q = [[-0.33, 1], [0.33, -1], [0.33, 1], [-0.33, -1]].map(([u, s]) => ({ p: nahe(api.N, ...ort(u, s * 0.66), 0.3), auf: ort(u, s * 0.272) })).filter(q => q.p); // prettier-ignore
        if (!Q.length) return 'Rund um den Tisch ist es zum Schneiden zu eng.';
        const n = Math.min(3, Q.length, Math.max(1, Math.ceil(L.length * 0.5)));
        M.bretter = Q.slice(0, n).map(q => q.auf);
        M.ort = { x: T.x, y: T.y, r: 1.2 };
        L.sort((p, q) => weit([p.x, p.y], [T.x, T.y]) - weit([q.x, q.y], [T.x, T.y]));
        verteile(M, api, L.slice(0, n), Q.slice(0, n).map(q => q.p), (_, i) => ({ blick: Q[i].auf })); // prettier-ignore
      },
      takt(M, F, api, u) {
        const h = hier(M, F);
        for (const a of h) a.teller = null;
        alle(M, F, api, 'schneidet');
        if (Math.floor(u / 1.7) !== Math.floor((u - api.dt) / 1.7)) F.E.push({ art: 'klopf', x: M.ort.x, y: M.ort.y });
        for (const t of [3, 13, 23])
          if (api.jetzt(M, t) && h.length) api.wort(h[((t / 10) % h.length) | 0], 'schnippeln');
      },
    },
    // ---- the cake with the candles: they sing, she blows, they clap
    staendchen: {
      name: 'Ständchen',
      dauer: 19,
      an(M, F, api) {
        const L = frei(F, api, { grill: true });
        if (L.length < 2 || (F.G.some(a => a.star) && !L.some(a => a.star))) return warte('Zum Singen sind noch zu wenige da.'); // prettier-ignore
        const s = L.find(a => a.star) || L.find(a => a.kind) || L[0],
          B = L.filter(a => a !== s),
          t = B.find(a => !a.kind) || B[0],
          C = B.filter(a => a !== t),
          r = Math.max(1.35, (C.length * 0.62) / 3.6),
          c = rund(api, Math.min(2.4, r + 0.3), mitteVon(F), 20);
        if (!c) return 'Für einen Halbkreis mit allen ist nirgends Platz.';
        M.star = s.i;
        M.torte = t.i;
        const w = azVon(mitteVon(F)[0] - c.x || 1e-6, mitteVon(F)[1] - c.y);
        M.ort = { x: c.x, y: c.y, r };
        M.vorn = [c.x + Math.sin(w * RAD) * 0.85, c.y + Math.cos(w * RAD) * 0.85];
        if (!offen(api.N, M.vorn)) M.vorn = nahe(api.N, M.vorn[0], M.vorn[1], 1) || M.vorn;
        hol(M, api, s, nahe(api.N, c.x, c.y, 0.8) || [c.x, c.y], { blick: M.vorn });
        hol(M, api, t, api.tischPlatz(t) || [c.x + Math.sin((w + 60) * RAD) * r, c.y + Math.cos((w + 60) * RAD) * r], { blick: [c.x, c.y] }); // prettier-ignore
        verteile(M, api, C, ring(api.N, c.x, c.y, r, C.length, w + 35, w + 325), () => ({ blick: [c.x, c.y] }));
      },
      los(M, F) {
        M.kerzen = F.D.ballons ? 8 : 5;
        const t = F.G[M.torte];
        t.teller = null;
        t.traegt = 'torteK';
        F.E.push({ art: 'lied', lied: 'hoch', x: M.ort.x, y: M.ort.y, dauer: 11 });
      },
      takt(M, F, api, u) {
        const s = F.G[M.star],
          t = F.G[M.torte];
        if (da(M, t)) {
          if (!M.steht) {
            M.steht = hin(api, t, M.vorn, 0.8) || u > 9;
            api.pose(t, 'traegt');
          } else t.tun.blick = [s.x, s.y];
        }
        const C = hier(M, F).filter(a => a !== s && a !== t);
        for (const a of hier(M, F)) if (a !== t) a.teller = null;
        alle(M, F, api, u < 11.5 ? 'singt' : u < 13.6 ? 'steht' : 'klatscht', C);
        if (api.jetzt(M, 1)) api.wort(C[0] || t, 'singt', { star: s.name });
        if (u < 12) api.pose(s, 'freut');
        else if (u < 13.2) api.pose(s, 'puste');
        else api.pose(s, 'jubelt');
        if (api.jetzt(M, 13)) {
          M.aus0 = true; // the candles are out
          F.E.push({ art: 'puste', x: t.x, y: t.y });
        }
        if (api.jetzt(M, 13.7)) {
          F.E.push({ art: 'konfetti', x: s.x, y: s.y }, { art: 'beifall', x: s.x, y: s.y, dauer: 4 });
          api.wort(s, 'danke');
        }
      },
      ende(M, F) {
        const t = F.G[M.torte];
        if (t.traegt === 'torteK') t.traegt = 'torte';
        F.gesungen = true;
      },
    },
    // ---- a few words
    rede: {
      name: 'Eine Rede',
      dauer: 22,
      an(M, F, api) {
        const L = frei(F, api);
        if (L.length < 3) return warte('Zum Zuhören sind noch zu wenige da.');
        const E = L.filter(a => !a.kind && !a.star),
          s = E.sort((a, b) => b.alter - a.alter)[0] || L[0],
          C = L.filter(a => a !== s),
          r = Math.max(1.7, (C.length * 0.64) / 3),
          c = rund(api, Math.min(2.4, r * 0.8), mitteVon(F), 20);
        if (!c) return 'Für einen Halbkreis mit allen ist nirgends Platz.';
        const w = azVon(mitteVon(F)[0] - c.x || 1e-6, mitteVon(F)[1] - c.y),
          x = c.x - Math.sin(w * RAD) * r * 0.45,
          y = c.y - Math.cos(w * RAD) * r * 0.45;
        M.redner = s;
        M.ort = { x, y, r };
        hol(M, api, s, nahe(api.N, x, y, 1) || [c.x, c.y], { blick: [c.x + Math.sin(w * RAD) * 2, c.y + Math.cos(w * RAD) * 2] }); // prettier-ignore
        verteile(M, api, C, ring(api.N, x, y, r, C.length, w - 92, w + 92), () => ({ blick: [x, y] }));
      },
      takt(M, F, api, u) {
        const s = M.redner,
          C = hier(M, F).filter(a => a !== s);
        s.glas = api.getraenk(s);
        s.redet = u < 16;
        api.pose(s, u < 16 ? 'redet' : 'prost');
        const lach = (u > 6 && u < 8.4) || (u > 11.5 && u < 13.6);
        alle(M, F, api, u > 16.6 ? 'prost' : u > 14.4 && u < 16.6 ? 'klatscht' : lach ? 'lacht' : 'hoert', C);
        for (const [t, i] of [
          [0.6, 0],
          [4, 1],
          [9.4, 2],
        ])
          if (api.jetzt(M, t)) api.wort(s, 'rede', { i, star: (F.G.find(a => a.star) || s).name });
        if (api.jetzt(M, 6.1) || api.jetzt(M, 11.6)) api.lachen(C, 3);
        if (api.jetzt(M, 14.4)) F.E.push({ art: 'beifall', x: M.ort.x, y: M.ort.y, dauer: 2.4 });
        if (api.jetzt(M, 17.6)) for (let i = 0; i < 3; i++) F.E.push({ art: 'klirren', x: M.ort.x, y: M.ort.y, g: 'f' }); // prettier-ignore
      },
    },
    // ---- all of them in one picture
    foto: {
      name: 'Gruppenfoto',
      dauer: 11,
      an(M, F, api) {
        const Q = F.P0.foto;
        if (!Q) return 'Für ein Bild mit allen fehlt eine freie Fläche von fünf Metern.';
        const L = frei(F, api, { grill: true });
        if (L.length < 2) return warte('Fürs Bild sind noch zu wenige da.');
        const f = (Q.az - 90) * RAD,
          r = Q.az * RAD,
          ort = (u, v) => [Q.x + Math.sin(r) * u + Math.sin(f) * v, Q.y + Math.cos(r) * u + Math.cos(f) * v];
        // the tall ones behind, children and the smaller ones in front; the last to come takes the picture unless the host does
        const S = L.slice().sort((a, b) => a.h - b.h),
          knipst = F.wirt || S.length < 5 ? null : S.filter(a => !a.kind).pop();
        if (knipst) S.splice(S.indexOf(knipst), 1);
        const wieViele = S.length > 4 ? Math.max(S.filter(a => a.kind).length, Math.floor(S.length * 0.42)) : 0,
          vorn = S.filter(a => !a.rock).slice(0, wieViele); // (nobody kneels in a skirt)
        for (const a of vorn) S.splice(S.indexOf(a), 1);
        M.platz = ort;
        M.kamera = ort(0, 2.3);
        M.auf = ort(0, -1.6);
        M.ort = { x: M.auf[0], y: M.auf[1], r: 2 };
        const blick = M.kamera,
          reihe = (R, v, kniet) => {
            // the birthday child in the middle
            R.sort((a, b) => !!a.star - !!b.star);
            const O = [];
            R.forEach((a, i) => (i % 2 ? O.push(a) : O.unshift(a)));
            if (R.some(a => a.star)) {
              const s = O.findIndex(a => a.star);
              const [q] = O.splice(s, 1);
              O.splice(Math.floor(O.length / 2), 0, q);
            }
            // (two by two arm in arm: um – the arm that lies round the neighbour)
            O.forEach((a, i) => {
              const um = kniet || a.kind ? null : i % 2 ? (O[i - 1].kind ? null : 'Left') : O[i + 1] && !O[i + 1].kind ? 'Right' : null; // prettier-ignore
              hol(M, api, a, nahe(api.N, ...ort((i - (O.length - 1) / 2) * 0.62, v), 0.7) || ort(0, v), { blick, kniet, um }); // prettier-ignore
            });
          };
        reihe(S, -2.1, false);
        reihe(vorn, -1.3, true);
        M.rand = k => ort((k % 2 ? 1 : -1) * (S.length / 2 + 0.2 + (k >> 1)) * 0.62, -2.1);
        if (knipst) {
          M.knipst = knipst.i;
          hol(M, api, knipst, nahe(api.N, blick[0], blick[1], 0.8) || blick, { blick: M.auf });
        }
      },
      los(M, F, api) {
        // whoever is late stands at the end of the back row: nobody climbs over the others
        let k = 0;
        for (const a of leute(M, F)) {
          if (da(M, a) || a.i === M.knipst) continue;
          const p = nahe(api.N, ...M.rand(k++), 0.7),
            T = a.dann && a.dann.M === M ? a.dann : a.tun && a.tun.M === M ? a.tun : null;
          if (!p || !T) continue;
          T.ziel = p;
          T.kniet = false;
          T.um = null;
          const Q = T === a.tun && a.zust === 'geht' ? pfad(api.N, [a.x, a.y], p) : null;
          if (Q) {
            a.pfad = Q;
            a.pi = 1;
            a.neu = a.neuT = true;
          }
        }
        M.nach = k;
        ruecken(M, F, api, 0.62);
      },
      takt(M, F, api, u) {
        const k = M.knipst === undefined ? null : F.G[M.knipst];
        // whoever was busy when they were called comes after all
        if (u < 4.4)
          for (const a of frei(F, api, { grill: true })) {
            const p = M.L.includes(a.i) ? null : nahe(api.N, ...M.rand(M.nach++), 0.7);
            if (p) hol(M, api, a, p, { blick: M.kamera, kniet: false, um: null });
          }
        // „Noch enger zusammen!“ – and once more when the last one has come
        if (api.jetzt(M, 3.6) || api.jetzt(M, 5)) ruecken(M, F, api, 0.53);
        for (const a of hier(M, F)) if (a.tun.eng && a !== k && schieb(api, a, a.tun.eng)) a.tun.eng = null;
        for (const a of hier(M, F)) {
          a.teller = null;
          if (a !== k) api.pose(a, u > 6.7 && u < 9.6 ? 'jubelt' : a.tun.kniet ? 'hockt' : 'foto');
        }
        // (no picture without the one who takes it – and if he is held up somewhere, somebody else from the end of the row takes the camera)
        if (k && !da(M, k) && u < 0.5) {
          const kommt = (k.tun && k.tun.M === M) || (k.dann && k.dann.M === M);
          M.harrt = (M.harrt || 0) + api.dt;
          if ((!kommt || M.harrt > 12) && !M.ersatz) {
            const e = hier(M, F)
              .filter(a => !a.kind && !a.star && !a.tun.kniet)
              .sort((a, b) => weit([b.x, b.y], M.auf) - weit([a.x, a.y], M.auf))[0];
            M.ersatz = true;
            if (e) {
              if (k.dann && k.dann.M === M) k.dann = null;
              M.knipst = e.i;
              M.harrt = 0;
              // whoever comes late after all stands with the others
              if (kommt && k.tun && k.tun.M === M) Object.assign(k.tun, { ziel: M.rand(0), kniet: false, um: null });
              api.pose(e, null);
              Object.assign(e.tun, { ziel: nahe(api.N, ...M.kamera, 0.8) || M.kamera, blick: M.auf, um: null });
              e.pfad = pfad(api.N, [e.x, e.y], e.tun.ziel) || [[e.x, e.y], e.tun.ziel];
              e.pi = 1;
              e.zust = 'geht';
              e.stau = 0;
              e.neu = e.neuT = true;
            }
          }
          if (M.harrt < 25) return void (M.u = 0.3);
        }
        if (k && da(M, k)) api.pose(k, 'knipst');
        // somebody is still on his way: they wait for him, a little while
        const f = u > 4.4 && u < 5 && leute(M, F).find(a => !da(M, a) && a.tun && a.tun.M === M);
        if (f && (M.wartet = (M.wartet || 0) + api.dt) < 11) {
          if (!M.rief && (M.rief = true)) api.wort(k || hier(M, F)[0] || f, 'fotoWarte', { name: f.name });
          return void (M.u = 4.4);
        }
        if (api.jetzt(M, 0.6)) api.wort(k || leute(M, F)[0], 'foto', { i: 0 });
        if (api.jetzt(M, 3.4)) api.wort(k || leute(M, F)[0], 'foto', { i: 1 });
        if (api.jetzt(M, 6.7)) api.wort(k || leute(M, F)[0], 'foto', { i: 2 });
        if (api.jetzt(M, 5.8) || api.jetzt(M, 8.7))
          F.E.push({ art: 'blitz', x: M.kamera[0], y: M.kamera[1], auf: M.auf, nr: u < 7 ? 0 : 1 });
        if (api.jetzt(M, 9.4)) api.lachen(hier(M, F), 3);
      },
    },
    // ---- in pairs on the lawn or the terrace
    tanz: {
      name: 'Tanz',
      dauer: 44,
      streng: true,
      an(M, F, api) {
        const T = F.P0.tanz;
        if (!T) return 'Zum Tanzen fehlt eine freie Fläche von vier Metern.';
        const L = frei(F, api),
          E = L.filter(a => !a.kind),
          K = L.filter(a => a.kind);
        if (E.length < 2) return warte('Zum Tanzen sind noch zu wenige da.');
        const rr = Math.max(0, T.r - 0.62),
          m = Math.min(Math.floor(E.length / 2), rr < 0.75 ? 1 : Math.max(1, Math.floor((6.283 * rr) / 1.5)));
        M.ort = { x: T.x, y: T.y, r: T.r };
        M.rr = m === 1 ? 0 : rr;
        M.paare = [];
        const FR = E.filter(a => a.g === 'f'),
          MA = E.filter(a => a.g === 'm');
        for (let i = 0; i < m; i++) {
          const a = FR.shift() || MA.shift(),
            b = MA.shift() || FR.shift();
          M.paare.push([a.i, b.i]);
        }
        M.paare.forEach((q, i) => {
          const S = paarOrt(M, i, 0);
          hol(M, api, F.G[q[0]], S[0]);
          hol(M, api, F.G[q[1]], S[1]);
        });
        // the others stand round it and clap, the children jump
        const rest = E.filter(a => !M.L.includes(a.i)).concat(K);
        verteile(M, api, rest, ring(api.N, T.x, T.y, T.r + 0.75, rest.length), () => ({
          blick: [T.x, T.y],
          rand: true,
        }));
      },
      los(M, F) {
        M.paare = M.paare.filter(q => q.every(i => M.L.includes(i)));
        if (!M.paare.length) return (M.fertig = true);
        F.E.push({ art: 'tanzmusik', x: M.ort.x, y: M.ort.y, an: true, dauer: this.dauer });
      },
      takt(M, F, api, u) {
        M.paare.forEach((q, i) => {
          const S = paarOrt(M, i, u),
            [a, b] = q.map(j => F.G[j]);
          if (!da(M, a) || !da(M, b)) return;
          for (const [w, k] of [
            [a, 0],
            [b, 1],
          ]) {
            const e = Math.min(1, api.dt * 5),
              x = w.x + (S[k][0] - w.x) * e,
              y = w.y + (S[k][1] - w.y) * e;
            if (api.geht(w, x, y)) {
              w.x = x;
              w.y = y;
            }
            w.teller = w.glas = null;
            // now and then they let go and each does what he likes
            api.pose(w, (u + i * 5) % 17 > 11 ? 'tanz' : 'paar');
          }
          a.tun.blick = [b.x, b.y];
          b.tun.blick = [a.x, a.y];
        });
        for (const a of hier(M, F)) if (a.tun.rand) api.pose(a, a.kind ? 'huepft' : 'klatscht');
        if (api.jetzt(M, 9) || api.jetzt(M, 27)) api.lachen(hier(M, F), 2);
        if (api.jetzt(M, 14)) api.wort(F.G[M.paare[0][0]], 'tanz');
      },
      ende(M, F) {
        F.E.push({ art: 'tanzmusik', an: false });
      },
    },
    // ---- one behind the other through the garden
    polonaise: {
      name: 'Polonaise',
      dauer: 60,
      streng: true,
      an(M, F, api) {
        const L = frei(F, api, { grill: true });
        if (L.length < 3) return warte('Für eine Polonaise sind noch zu wenige da.');
        const E = L.filter(a => !a.kind),
          O = [E[0] || L[0]];
        // the birthday child leads
        const s = L.find(a => a.star);
        if (s) O[0] = s;
        for (const a of L) if (!O.includes(a)) O.push(a);
        M.reihe = O.map(a => a.i);
        const { N } = api,
          m = nahe(N, ...mitteVon(F), 4);
        if (!m) return 'Für eine Polonaise ist es hier zu eng.';
        if (F.wirt && F.wirt.fuehrt) {
          // behind the host, wherever he goes
          M.wirt = true;
          M.spur = [[F.wirt.x, F.wirt.y]];
          M.L = [];
          for (const i of M.reihe) {
            const p = nahe(N, F.wirt.x, F.wirt.y, 3, (x, y) => api.platzFrei(x, y, F.G[i], 0.6) && Math.hypot(x - F.wirt.x, y - F.wirt.y) > 0.9); // prettier-ignore
            hol(M, api, F.G[i], p || m);
          }
          M.S = [0];
          return;
        }
        // a round over the places of the garden, along the paths
        const T = tour(api, 3, { ok: q => weit([q.x, q.y], m) < 24 }).map(q => q.zuP);
        if (F.P0.feuer) T.push(nahe(N, F.P0.feuer.x + 1.9, F.P0.feuer.y, 2) || m);
        let P = [m.slice()];
        for (const z of [...T, m]) {
          const Q = pfad(N, P[P.length - 1], z);
          if (Q) P.push(...Q.slice(1));
        }
        P = P.filter((p, i) => !i || weit(p, P[i - 1]) > 0.05);
        if (P.length < 3) return 'Für eine Polonaise ist es hier zu eng.';
        const vor = (O.length - 1) * 0.8;
        M.P = ohneSchleifen(rechts(N, glatt(N, P), 0.34), vor + 0.8);
        M.S = lang(M.P);
        if (M.S[M.S.length - 1] < vor + 10) return 'Für eine Polonaise ist der Weg durch den Garten zu kurz.';
        M.s = vor;
        M.ort = { x: m[0], y: m[1], r: 2 };
        O.forEach((a, k) => {
          const q = aufLinie(M.P, M.S, vor - k * 0.8);
          hol(M, api, a, [q[0], q[1]], { az: q[2] });
        });
      },
      los(M, F) {
        F.E.push({ art: 'tanzmusik', stueck: 'polonaise', an: true, x: 0, y: 0, dauer: this.dauer });
      },
      takt(M, F, api, u, dt) {
        const O = M.reihe.map(i => F.G[i]).filter(a => da(M, a));
        if (!O.length) return (M.fertig = true);
        let s;
        if (M.wirt) {
          const w = F.wirt,
            e = M.spur[M.spur.length - 1];
          if (w && weit([w.x, w.y], e) > 0.12) {
            M.spur.push([w.x, w.y]);
            M.S.push(M.S[M.S.length - 1] + weit([w.x, w.y], e));
            if (M.spur.length > 600) {
              M.spur.splice(0, 100);
              M.S.splice(0, 100);
            }
          }
          s = M.S[M.S.length - 1] - 0.95;
          if (!w || u > 170) M.fertig = true;
        } else {
          // somebody in the way of one of them: they wait until he has stepped aside
          const n = Math.min(M.S[M.S.length - 1], M.s + 0.95 * dt);
          let zu = null;
          for (const b of F.G) {
            if (!api.da(b) || O.includes(b)) continue;
            for (let k = 0; k < O.length; k++) {
              const q = aufLinie(M.P, M.S, n + (k ? 0 : 0.35) - k * 0.8),
                d = weit([b.x, b.y], q);
              if (d < 0.62) api.weiter(b);
              if (d > 0.52) continue;
              zu = b;
              // he does not get away: they shoo him aside
              if (M.halt > 0.6 && b.zust !== 'sitzt') {
                const c = Math.cos(q[2] * RAD),
                  e = -Math.sin(q[2] * RAD),
                  r = (b.x - q[0]) * c + (b.y - q[1]) * e > 0 ? 1 : -1;
                for (const g of [r, -r]) {
                  const x = b.x + c * g * 1.3 * dt,
                    y = b.y + e * g * 1.3 * dt;
                  if (!api.geht(b, x, y)) continue;
                  b.x = x;
                  b.y = y;
                  break;
                }
              }
              break;
            }
          }
          M.halt = zu ? (M.halt || 0) + dt : 0;
          // … and until the last one has caught up
          if ((!zu || M.halt > 6) && O.every((a, k) => weit([a.x, a.y], aufLinie(M.P, M.S, M.s - k * 0.8)) < 0.6))
            M.s = n;
          s = M.s;
          if (M.s >= M.S[M.S.length - 1] - 0.05) M.fertig = true;
        }
        const P = M.wirt ? M.spur : M.P;
        O.forEach((a, k) => {
          const z = s - k * 0.8;
          a.v = 0;
          api.pose(a, k || M.wirt ? 'kette' : 'fuehrt');
          if (z < M.S[0]) return;
          const q = aufLinie(P, M.S, z),
            l = Math.hypot(q[0] - a.x, q[1] - a.y),
            e = Math.min(1, (1.9 * dt) / Math.max(l, 1e-6)),
            x = a.x + (q[0] - a.x) * e,
            y = a.y + (q[1] - a.y) * e;
          a.tun.az = q[2];
          if (!api.geht(a, x, y)) return;
          a.v = Math.min(1.4, (l * e) / dt);
          a.x = x;
          a.y = y;
          a.teller = a.glas = null;
        });
        if (api.jetzt(M, 6) || api.jetzt(M, 26)) api.lachen(O, 2);
        if (api.jetzt(M, 3)) api.wort(O[0], 'polonaise');
      },
      ende(M, F) {
        F.E.push({ art: 'tanzmusik', an: false });
      },
    },
    // ---- Wikingerschach: five blocks a side, the king in the middle, six sticks a turn
    spiel: {
      name: 'Wikingerschach',
      dauer: 95,
      an(M, F, api) {
        const Q = F.P0.spiel;
        if (!Q) return 'Für Wikingerschach fehlt eine freie Rasenfläche von acht mal fünf Metern.';
        const L = frei(F, api).slice(0, 8);
        if (L.length < 2) return warte('Zum Spielen sind noch zu wenige da.');
        M.ort = Q;
        const r = Q.az * RAD,
          f = (Q.az - 90) * RAD;
        M.welt = (u, v) => [Q.x + Math.sin(r) * u + Math.sin(f) * v, Q.y + Math.cos(r) * u + Math.cos(f) * v];
        M.team = [[], []];
        L.forEach((a, i) => M.team[i % 2].push(a.i));
        M.team.forEach((T, s) =>
          T.forEach((i, k) => {
            const p = M.welt((s ? 1 : -1) * (Q.w / 2 + 0.42), (k - (T.length - 1) / 2) * Math.min(1.1, Q.d / T.length));
            hol(M, api, F.G[i], nahe(api.N, p[0], p[1], 0.8) || p, { blick: [Q.x, Q.y] });
          })
        );
        M.klotz = [];
        for (const s of [0, 1])
          for (let i = 0; i < 5; i++)
            M.klotz.push({ s, p: M.welt((s ? 1 : -1) * Q.w * 0.5, ((i - 2) * Q.d) / 5.4), um: 0 });
        M.koenig = { p: [Q.x, Q.y], um: 0 };
        M.dran = 0;
        M.nr = 0;
        M.wurf = null;
        M.liegen = [];
        const zu = F.G.filter(a => !L.includes(a) && frei(F, api).includes(a));
        verteile(M, api, zu, ring(api.N, ...M.welt(0, Q.d / 2 + 1), 0.4, 1).concat(ring(api.N, ...M.welt(1.4, Q.d / 2 + 1), 0.3, 1), ring(api.N, ...M.welt(-1.4, Q.d / 2 + 1), 0.3, 1)), () => ({ blick: [Q.x, Q.y], rand: true })); // prettier-ignore
      },
      takt(M, F, api, u) {
        const T = M.team[M.dran].map(i => F.G[i]).filter(a => da(M, a));
        if (!T.length) return (M.fertig = true);
        for (const a of hier(M, F)) {
          a.teller = null;
          if (a !== M.werfer) api.pose(a, u - (M.jubel ?? -9) < 1.8 && M.team[M.jubelt].includes(a.i) ? 'jubelt' : a.tun.rand ? 'klatschtSanft' : 'steht'); // prettier-ignore
        }
        if (M.sieger !== undefined) {
          if (u - M.siegU > 5) M.fertig = true;
          for (const i of M.team[M.sieger]) if (da(M, F.G[i])) api.pose(F.G[i], 'jubelt');
          return;
        }
        if (!M.wurf) {
          // the next one aims
          const a = T[M.nr % T.length],
            feind = M.klotz.filter(k => k.s !== M.dran && !k.um),
            z = feind.length ? feind[Math.floor(api.R() * feind.length)] : M.koenig,
            // the longer it lasts the better they get
            trifft = api.R() < 0.36 + Math.min(0.34, u / 170) - (z === M.koenig ? 0.1 : 0),
            s = trifft ? 0 : 0.28 + api.R() * 0.7,
            w = api.R() * 6.283;
          M.werfer = a;
          M.wurf = {
            t: u,
            von: [a.x, a.y],
            nach: [z.p[0] + Math.cos(w) * s, z.p[1] + Math.sin(w) * s],
            z,
            trifft,
            wer: a.i,
          };
          a.tun.blick = z.p;
          api.pose(a, 'wirft');
        } else {
          const W = M.wurf,
            t = u - W.t;
          if (t > 1.75 && !W.da) {
            W.da = true;
            M.liegen.push([W.nach[0], W.nach[1], api.R() * 180]);
            F.E.push({ art: W.trifft ? 'klotz' : 'plumps', x: W.nach[0], y: W.nach[1] });
            if (W.trifft) {
              W.z.um = u;
              M.jubel = u;
              M.jubelt = M.dran;
              if (W.z === M.koenig) {
                M.sieger = M.dran;
                M.siegU = u;
                api.wort(M.werfer, 'gewonnen');
                api.lachen(hier(M, F), 3);
              } else if (api.R() < 0.5) api.wort(M.werfer, 'treffer');
            } else if (api.R() < 0.25) api.wort(M.werfer, 'daneben');
          }
          if (t > 2.5) {
            M.wurf = null;
            M.nr++;
            if (M.nr % 6 === 0) {
              M.dran = 1 - M.dran;
              M.liegen = [];
            }
            // late: whoever has more left standing may try the king
            if (u > 78) for (const k of M.klotz) if (k.s !== M.dran && !k.um && api.R() < 0.6) k.um = u;
          }
        }
      },
      ende(M, F) {
        F.gewonnen = M.sieger === undefined ? null : M.team[M.sieger].map(i => F.G[i].name);
      },
    },
    // ---- blindfolded on all fours, the wooden spoon in the hand
    topfschlagen: {
      name: 'Topfschlagen',
      dauer: 60,
      an(M, F, api) {
        const L = frei(F, api),
          K = L.filter(a => a.kind);
        if (K.length < 1 || L.length < 2) return warte('Dafür sind noch zu wenige Kinder da.');
        const T = F.P0.tanz || rund(api, 2, mitteVon(F), 24);
        if (!T) return 'Zum Topfschlagen fehlt eine freie Wiese von vier Metern.';
        const r = Math.min(2.2, Math.max(1.7, (T.r || 2) + 0.2));
        M.ort = { x: T.x, y: T.y, r };
        M.kinder = K.slice(0, 3).map(a => a.i);
        const Z = L.length < 5 ? L : L.filter(a => a.kind || api.R() < 0.7).slice(0, 10);
        verteile(M, api, Z, ring(api.N, T.x, T.y, r, Z.length), () => ({ blick: [T.x, T.y] }));
        if (M.L.length < 2) return 'Zum Topfschlagen fehlt eine freie Wiese von vier Metern.';
        M.runde = -1;
        M.w = api.R() * 360;
      },
      takt(M, F, api, u, dt) {
        const { x, y, r } = M.ort;
        for (const a of hier(M, F)) if (a !== M.blind) api.pose(a, a.kind ? (u % 5 < 2.4 ? 'klatscht' : 'ruft') : 'klatschtSanft'); // prettier-ignore
        if (!M.blind) {
          M.runde++;
          const i = M.kinder[M.runde],
            a = i === undefined ? null : F.G[i];
          if (!a || !da(M, a)) return i === undefined ? (M.fertig = true) : undefined;
          M.blind = a;
          M.t0 = u;
          M.zurueck = [a.x, a.y];
          // the pot: on the other side, somewhere
          const w = azVon(a.x - x || 1e-6, a.y - y) + 180 + (api.R() - 0.5) * 110;
          M.topf = [x + Math.sin(w * RAD) * (r - 0.75), y + Math.cos(w * RAD) * (r - 0.75)];
          M.getroffen = 0;
          a.az = azVon(x - a.x || 1e-6, y - a.y);
          return;
        }
        const a = M.blind,
          t = u - M.t0;
        if (M.getroffen) {
          if (u - M.getroffen < 2.6) return void api.pose(a, u - M.getroffen < 1.4 ? 'kriecht' : 'jubelt');
          a.tun.az = undefined;
          if (hin(api, a, M.zurueck, 1.5) || u - M.getroffen > 6) M.blind = null;
          else api.pose(a, null);
          return;
        }
        if (t < 1.6) return void api.pose(a, 'kriecht');
        // it feels its way: roughly where they call from, with bends
        const d = Math.hypot(M.topf[0] - a.x, M.topf[1] - a.y),
          soll = azVon(M.topf[0] - a.x || 1e-6, M.topf[1] - a.y),
          irrt = Math.sin(t * 0.9 + M.w) * Math.max(0, 75 - t * 6),
          az = a.az + clamp(NZ.dreh(a.az, soll + irrt), -70 * dt, 70 * dt),
          v = 0.36;
        a.tun.az = a.az = az;
        const nx = a.x + Math.sin(az * RAD) * v * dt,
          ny = a.y + Math.cos(az * RAD) * v * dt;
        if (d > 0.42 && api.geht(a, nx, ny)) {
          a.x = nx;
          a.y = ny;
        }
        a.kriechV = d > 0.42 ? v : 0;
        api.pose(a, 'kriecht');
        if (Math.floor(t / 3) !== M.ruf) {
          M.ruf = Math.floor(t / 3);
          const Q = hier(M, F).filter(b => b !== a);
          if (Q.length) api.wort(Q[Math.floor(api.R() * Q.length)], 'heiss', { d, name: a.name });
          F.E.push({ art: 'klopf', x: a.x, y: a.y });
        }
        if (d < 0.5 || t > 17) {
          M.getroffen = u;
          F.E.push({ art: 'topf', x: M.topf[0], y: M.topf[1] });
          api.lachen(hier(M, F), 2);
          api.wort(a, 'topf');
        }
      },
    },
    // ---- from note to note over the places of the garden to a box of small things
    schatzsuche: {
      name: 'Schatzsuche',
      dauer: 110,
      an(M, F, api) {
        const L = frei(F, api),
          K = L.filter(a => a.kind),
          Z = K.length ? K : L.slice(0, 6);
        if (!Z.length) return warte('Für die Schatzsuche sind noch keine Kinder da.');
        M.T = tour(api, 4, { weit: true, ok: q => q.art !== 'bach' });
        if (M.T.length < 2) return 'Für eine Schatzsuche fehlen Verstecke: Sträucher, ein Beet, ein Weidentipi.';
        M.i = 0;
        M.ort = { x: M.T[0].x, y: M.T[0].y, r: 2 };
        M.wer = Z.map(a => a.i);
        for (const a of Z) hol(M, api, a, umOrt(api, M.T[0], a), { rennt: true, blick: [M.T[0].x, M.T[0].y] });
        const e = L.find(a => !a.kind && !Z.includes(a));
        if (e) hol(M, api, e, umOrt(api, M.T[0], e), { blick: [M.T[0].x, M.T[0].y] });
      },
      takt(M, F, api, u, dt) {
        const Z = leute(M, F).filter(a => a.tun && a.tun.M === M),
          h = Z.filter(a => da(M, a));
        if (!Z.length) return (M.fertig = true);
        for (const a of h) api.pose(a, M.schatz ? 'jubelt' : 'sucht');
        if (M.schatz) {
          if (u - M.schatz > 6) M.fertig = true;
          return;
        }
        M.w = h.length >= Math.max(1, Z.length * 0.6) ? (M.w || 0) + dt : 0;
        M.zeit = (M.zeit || 0) + dt;
        if (M.w > 3.2 || M.zeit > 26) {
          const q = M.T[M.i];
          M.zettel = [q.x, q.y];
          if (M.i === M.T.length - 1) {
            M.schatz = u;
            F.schatz = q.name;
            F.E.push({ art: 'schatz', x: q.zuP[0], y: q.zuP[1] }, { art: 'konfetti', x: q.zuP[0], y: q.zuP[1] });
            if (h[0]) api.wort(h[0], 'schatz', { ort: q });
            api.lachen(h, 3);
            return;
          }
          M.i++;
          M.w = M.zeit = 0;
          const z = M.T[M.i];
          if (h[0]) api.wort(h[0], 'zettel', { ort: z });
          F.E.push({ art: 'zettel', x: q.x, y: q.y });
          M.ort = { x: z.x, y: z.y, r: 2 };
          for (const a of Z) {
            const p = umOrt(api, z, a);
            if (!p) continue;
            const T = a.tun;
            T.ziel = p;
            T.blick = [z.x, z.y];
            T.rennt = a.kind;
            api.pose(a, null);
            api.start(a, T);
          }
        }
      },
    },
    // ---- songs at the fire, bread on a stick
    gitarre: {
      name: 'Am Feuer',
      dauer: 75,
      an(M, F, api) {
        const f = F.P0.feuer && F.feuerAn ? F.P0.feuer : null,
          c = f ? [f.x, f.y] : mitteVon(F),
          L = frei(F, api);
        if (L.length < 2) return warte('Für ein Lied sind noch zu wenige da.');
        const S = api.N.sitze
          .filter(
            s =>
              (f ? s.feuer || Math.hypot(s.x - c[0], s.y - c[1]) < 3.4 : Math.hypot(s.x - c[0], s.y - c[1]) < 6) &&
              !s.nur &&
              ['sitzen', 'boden'].includes(s.art) &&
              !s.innen
          ) // prettier-ignore
          .sort((a, b) => (a.art === 'boden') - (b.art === 'boden'));
        M.ort = { x: c[0], y: c[1], r: 2 };
        M.feuer = !!f;
        const E = L.filter(a => !a.kind).sort((a, b) => a.alter - b.alter),
          g = E[Math.floor(E.length / 3)] || L[0],
          O = [g, ...L.filter(a => a !== g)];
        M.spielt = g.i;
        const steh = [];
        for (const a of O) {
          const s = S.find(q => q.wer === null || q.wer === a.i);
          if (s && a.zust !== 'sitzt') {
            S.splice(S.indexOf(s), 1);
            s.wer = a.i;
            s.mal++;
            hol(M, api, a, s.zuP, { s, art: 'sitzen' });
          } else if (s && a.tun && a.tun.s === s) {
            // sits there already
            S.splice(S.indexOf(s), 1);
            a.tun.M = M;
            a.tun.dauer = 1e9;
            a.tun.wichtig = true;
            M.L.push(a.i);
          } else steh.push(a);
        }
        const besetzt = api.N.sitze.filter(s => s.wer !== null && Math.hypot(s.x - c[0], s.y - c[1]) < 4);
        const P = ring(api.N, c[0], c[1], f ? Math.max(2.1, (f.r || 1.6) + 0.7) : 2.4, 16).filter(p =>
          besetzt.every(s => weit([s.x, s.y], p) > 0.75 && weit(s.zuP, p) > 0.5)
        );
        verteile(M, api, steh, P, () => ({ blick: c }));
      },
      los(M, F) {
        F.E.push({ art: 'lied', lied: 'gitarre', x: M.ort.x, y: M.ort.y, dauer: 66 });
      },
      takt(M, F, api, u) {
        for (const a of hier(M, F)) {
          a.teller = null;
          if (a.i === M.spielt) api.pose(a, 'gitarre');
          else if (M.feuer && (a.kind || a.i % 3 === 1)) api.pose(a, 'stock');
          else api.pose(a, (u + a.i * 7) % 24 < 9 ? 'singt' : M.feuer ? 'warm' : 'hoert');
        }
        if (api.jetzt(M, 2)) api.wort(F.G[M.spielt], 'gitarre');
        if (api.jetzt(M, 20) && M.feuer) {
          const k = hier(M, F).find(a => a.pose === 'stock');
          if (k) api.wort(k, 'stockbrot');
        }
        if (api.jetzt(M, 38)) api.lachen(hier(M, F), 2);
        if (api.jetzt(M, 70)) F.E.push({ art: 'beifall', x: M.ort.x, y: M.ort.y, dauer: 3 });
      },
    },
    // ---- a sheet, a small projector, blankets
    film: {
      name: 'Der Film',
      dauer: 95,
      an(M, F, api) {
        const L = frei(F, api),
          Q = F.P0.leinwand;
        if (!Q) return 'Für Leinwand und Decken fehlt eine freie Fläche von fünf mal sieben Metern.';
        if (L.length < 1) return warte('Für den Film sind noch zu wenige da.');
        const S = api.N.sitze.filter(s => s.nur === 'film' && s.wer === null);
        M.ort = { x: Q.x, y: Q.y, r: 3 };
        for (const a of L.sort((p, q) => !!q.kind - !!p.kind)) {
          const s = S.shift();
          if (!s) break;
          s.wer = a.i;
          s.mal++;
          hol(M, api, a, s.zuP, { s, art: 'sitzen' });
        }
      },
      los(M, F) {
        F.film = true;
        F.E.push({ art: 'film', an: true, x: M.ort.x, y: M.ort.y });
      },
      takt(M, F, api, u) {
        for (const a of hier(M, F)) api.pose(a, a.i % 3 === 0 ? 'popcorn' : 'schautFilm');
        for (const t of [16, 34, 47, 66, 82]) if (api.jetzt(M, t)) api.lachen(hier(M, F), 3);
        if (api.jetzt(M, 5)) api.wort(leute(M, F)[0], 'film', { i: 0 });
        if (api.jetzt(M, 52)) api.wort(leute(M, F)[leute(M, F).length - 1], 'film', { i: 1 });
        void u;
      },
      ende(M, F) {
        F.film = false;
        F.E.push({ art: 'film', an: false }, { art: 'beifall', x: M.ort.x, y: M.ort.y, dauer: 3 });
      },
    },
    // ---- poles, pegs, the third hand that is always missing
    zelte: {
      name: 'Zelte aufbauen',
      dauer: 34,
      an(M, F, api) {
        if (!F.zelte.length) return F.P0.zelteSoll ? 'Für ein Zelt fehlt eine ebene freie Fläche von drei mal drei Metern.' : 'Es gibt genug Betten.'; // prettier-ignore
        const L = frei(F, api);
        if (!L.length) return warte('Zum Aufbauen sind noch zu wenige da.');
        M.ort = { x: F.zelte[0].x, y: F.zelte[0].y, r: 2 };
        F.zelte.forEach((z, i) => {
          z.da = true;
          const f = (z.az - 90) * RAD,
            r = z.az * RAD;
          for (const [u, v] of [
            [-1.3, 0.7],
            [1.3, -0.7],
          ]) {
            const p = nahe(
                api.N,
                z.x + Math.sin(r) * u + Math.sin(f) * v,
                z.y + Math.cos(r) * u + Math.cos(f) * v,
                0.9
              ),
              a = L.shift();
            if (p && a) hol(M, api, a, p, { blick: [z.x, z.y], zelt: i });
          }
        });
      },
      takt(M, F, api, u, dt) {
        for (const a of hier(M, F)) {
          const z = F.zelte[a.tun.zelt];
          api.pose(a, z.auf < 1 ? ((u + a.i * 3) % 9 < 5.5 ? 'kniet' : 'zieht') : 'klatscht');
          z.auf = Math.min(1, z.auf + dt / 46);
        }
        if (api.jetzt(M, 8)) api.wort(leute(M, F)[0], 'zelt', { i: 0 });
        if (api.jetzt(M, 19)) api.wort(leute(M, F)[Math.min(1, M.L.length - 1)], 'zelt', { i: 1 });
        if (F.zelte.every(z => z.auf >= 1)) M.steht = (M.steht || 0) + dt;
        if (M.steht > 2.5) M.fertig = true;
      },
      ende(M, F) {
        for (const z of F.zelte) z.auf = 1;
      },
    },
    // ---- into the tents, into the beds of the house; whoever finds no place drives home
    schlafen: {
      name: 'Gute Nacht',
      dauer: 60,
      an(M, F, api) {
        M.ort = null;
        M.bett = F.N.W.betten || 0;
        M.sofa = F.N.W.wc ? 6 : 0; // (in a house one lives in a few more find a place on the floor of the living room)
        M.Z = F.zelte.map((z, i) => ({ i, z, frei: 2 }));
        M.gut = new Set();
        for (const z of F.zelte) z.auf = z.auf || 1;
        const L = this.betten(M, F, api);
        if (!M.L.length) return 'Für niemanden ist ein Schlafplatz da.';
        api.wort(L[0], 'nacht');
      },
      // who is there and has no place for the night yet gets one, the oldest first
      betten(M, F, api) {
        const L = F.G.filter(a => api.da(a) && !M.gut.has(a.i) && !(a.tun && a.tun.art === 'gehen')).sort((a, b) => b.alter - a.alter), // prettier-ignore
          h = F.N.W.haus;
        for (const a of L) {
          M.gut.add(a.i);
          const auf = F.D.auf + api.zuf(0, a.kind ? 20 : 55);
          a.dann = null;
          if (M.bett > 0 && h) {
            M.bett--;
            F.mess.bett.haus++;
            hol(M, api, a, h.zuP, { art: 'schlafen', tuer: 'haus', bis: auf, licht: true });
            continue;
          }
          const q = M.Z.find(e => e.frei > 0);
          if (q) {
            q.frei--;
            F.mess.bett.zelt++;
            const f = (q.z.az - 90) * RAD,
              p = nahe(api.N, q.z.x + Math.sin(f) * 1.55 + (q.frei ? 0.45 : -0.45) * Math.sin(q.z.az * RAD), q.z.y + Math.cos(f) * 1.55 + (q.frei ? 0.45 : -0.45) * Math.cos(q.z.az * RAD), 1.2); // prettier-ignore
            hol(M, api, a, p, { art: 'schlafen', tuer: 'zelt', zelt: q.i, bis: auf, blick: [q.z.x, q.z.y] });
            continue;
          }
          if (M.sofa > 0 && h) {
            M.sofa--;
            F.mess.bett.sofa++;
            hol(M, api, a, h.zuP, { art: 'schlafen', tuer: 'haus', bis: auf, licht: true });
            continue;
          }
          // no bed, no tent: in the car, or home
          const A = a.auto === undefined ? null : F.autos[a.auto];
          if (A && !A.rad) {
            F.mess.bett.auto++;
            hol(M, api, a, nahe(api.N, A.x, A.y, 3.4), { art: 'schlafen', tuer: 'wagen', bis: auf });
          } else {
            F.mess.bett.ohne++;
            a.heim = F.min;
          }
        }
        return L;
      },
      takt(M, F, api, u) {
        // (whoever was in the bathroom or in the kitchen just now goes to bed as soon as he is back)
        this.betten(M, F, api);
        const auf = F.G.some(a => !M.gut.has(a.i) && a.zust !== 'weg' && !(a.tun && a.tun.art === 'gehen'));
        if ((!auf && leute(M, F).every(a => a.zust === 'drin')) || u > 50) M.fertig = true;
      },
      bleibt: true,
    },
    // ---- a walk round: one of them shows the garden to the others
    rundgang: {
      name: 'Rundgang',
      dauer: 95,
      an(M, F, api) {
        const L = frei(F, api, { nur: a => !a.kind });
        if (L.length < 2) return warte('Für einen Rundgang sind noch zu wenige da.');
        M.T = tour(api, 4);
        if (!M.T.length) return 'Für einen Rundgang gibt es noch zu wenig zu sehen.';
        M.i = 0;
        const Z = L.slice(0, 8);
        M.ort = { x: M.T[0].x, y: M.T[0].y, r: 2 };
        M.fuehrt = Z[0].i;
        for (const a of Z) hol(M, api, a, umOrt(api, M.T[0], a), { blick: [M.T[0].x, M.T[0].y] });
      },
      takt(M, F, api, u, dt) {
        const Z = leute(M, F).filter(a => a.tun && a.tun.M === M),
          h = Z.filter(a => da(M, a)),
          q = M.T[M.i];
        if (!Z.length) return (M.fertig = true);
        for (const a of h) api.pose(a, a.i === M.fuehrt ? 'zeigt' : null);
        M.zeit = (M.zeit || 0) + dt;
        const genug = h.length >= Math.max(1, Z.length * 0.7);
        if (genug || M.zeit > 26) {
          if (!M.w) {
            M.w = 0.01;
            q.mal += h.length;
            const f = F.G[M.fuehrt];
            api.wort(da(M, f) ? f : h[0] || f, 'ort', { ort: q });
          }
          M.w += dt;
          if (M.w > 4 && !M.sagt) {
            M.sagt = true;
            const b = h.filter(a => a.i !== M.fuehrt);
            if (b.length) api.wort(b[Math.floor(api.R() * b.length)], 'staunt', { ort: q });
          }
        }
        if (M.w > 8) {
          M.i++;
          M.w = M.zeit = 0;
          M.sagt = false;
          if (M.i >= M.T.length) return (M.fertig = true);
          const z = M.T[M.i];
          M.ort = { x: z.x, y: z.y, r: 2 };
          for (const a of Z) {
            const p = umOrt(api, z, a);
            if (!p) continue;
            a.tun.ziel = p;
            a.tun.blick = [z.x, z.y];
            api.pose(a, null);
            api.start(a, a.tun);
          }
        }
      },
    },
    // ---- the host goes ahead, they come along and look at what he stops at
    fuehrung: {
      name: 'Mit dir durch den Garten',
      dauer: 400,
      an(M, F, api) {
        const L = frei(F, api);
        if (!F.wirt) return 'Dafür musst du selbst im Garten stehen.';
        if (!L.length) return warte('Zum Mitgehen sind noch zu wenige da.');
        M.ort = null;
        for (const a of L) hol(M, api, a, nahe(api.N, a.x, a.y, 1), { folgt: true });
        M.gesehen = new Set();
      },
      takt(M, F, api, u, dt) {
        const w = F.wirt,
          Z = leute(M, F).filter(a => a.tun && a.tun.M === M);
        if (!w || !Z.length) return (M.fertig = true);
        M.ruhe = w.v > 0.25 ? 0 : (M.ruhe || 0) + dt;
        M.t2 = (M.t2 || 0) - dt;
        if (M.t2 <= 0) {
          M.t2 = 0.8;
          Z.forEach((a, k) => {
            const d = Math.hypot(a.x - w.x, a.y - w.y),
              soll = 1.5 + (k % 3) * 0.55 + Math.floor(k / 3) * 0.35;
            if (d < soll + 0.9 && a.zust === 'moment') return;
            const p = nahe(api.N, w.x + Math.sin(k * 2.4) * soll, w.y + Math.cos(k * 2.4) * soll, 2, (x, y) => api.platzFrei(x, y, a, 0.6) && Math.hypot(x - w.x, y - w.y) > 1.1); // prettier-ignore
            if (!p) return;
            a.tun.ziel = p;
            a.tun.rennt = d > 7;
            api.pose(a, null);
            api.start(a, a.tun);
          });
        }
        for (const a of Z) a.tun.blick = M.q ? [M.q.x, M.q.y] : [w.x, w.y];
        // he stands still beside something: they look at it, one says what he thinks
        if (M.ruhe > 1.4) {
          const q = api.N.orte.map(o => [Math.hypot(o.x - w.x, o.y - w.y), o]).sort((a, b) => a[0] - b[0])[0];
          M.q = q && q[0] < 5 ? q[1] : null;
          if (M.q && !M.gesehen.has(M.q)) {
            M.gesehen.add(M.q);
            M.q.mal += Z.length;
            const h = Z.filter(a => da(M, a));
            if (h.length) api.wort(h[Math.floor(api.R() * h.length)], 'staunt', { ort: M.q });
            M.sagt = u + 3.6;
          }
          if (M.sagt && u > M.sagt) {
            M.sagt = 0;
            const h = Z.filter(a => da(M, a));
            if (h.length && M.q) api.wort(h[Math.floor(api.R() * h.length)], 'ort', { ort: M.q });
          }
        } else if (M.ruhe === 0) M.q = null;
      },
    },
    // ---- a quarter of an hour of rain: who finds a roof?
    schauer: {
      name: 'Regenschauer',
      dauer: 24,
      an(M, F, api) {
        const L = frei(F, api, { grill: false });
        const D = (F.N.W.dach || []).map(d => nahe(api.N, d[0], d[1], 1)).filter(Boolean);
        M.ort = null;
        M.dach = D.length;
        F.regen = true;
        const nass = verteile(M, api, L, D, () => ({ rennt: true })),
          h = F.N.W.haus,
          rein = F.N.W.rein && h && h.zuP ? nass.length : 0;
        F.mess.regen = { dach: D.length, trocken: M.L.length + rein, nass: nass.length - rein, haus: rein };
        for (const a of nass) {
          if (rein) {
            // the house stands open: they run in, and come out one after the other when it is over
            a.dann = { art: 'unterstand', ziel: h.zuP, tuer: 'haus', bis: F.min + 19 + api.zuf(0, 4), rennt: true, wichtig: true, dauer: 0 }; // prettier-ignore
            continue;
          }
          // under the next tree or in front of the house, holding something over the head
          const p = nahe(api.N, a.x, a.y, 7, (x, y) => (F.N.W.baeume || []).some(b => Math.hypot(b[0] - x, b[1] - y) < 1.6) && api.platzFrei(x, y, a, 0.6)) || (h && nahe(api.N, h.zuP[0], h.zuP[1], 3, (x, y) => api.platzFrei(x, y, a, 0.6))); // prettier-ignore
          if (p) hol(M, api, a, p, { rennt: true, nass: true });
        }
        F.E.push({ art: 'regen', an: true });
        if (L[0]) api.wort(L[0], 'regen');
        if (!M.L.length) M.L = [];
      },
      takt(M, F, api) {
        for (const a of hier(M, F)) api.pose(a, a.tun.nass ? 'nass' : 'steht');
        if (api.jetzt(M, 9)) {
          const h = hier(M, F);
          if (h.length) api.wort(h[0], h[0].tun.nass ? 'nass' : 'trocken');
        }
      },
      ende(M, F, api) {
        F.regen = false;
        F.E.push({ art: 'regen', an: false });
        // (a low sun and rain that moves on: a rainbow opposite it)
        const h = hier(M, F)[0] || F.G.find(a => api.da(a));
        if (h && F.min > F.dunkel - 210 && F.min < F.dunkel - 30) api.wort(h, 'regenbogen');
      },
      sofort: true,
    },
  };
  // where the two of pair i are, u seconds into the dance
  function paarOrt(M, i, u) {
    const m = M.paare.length,
      w = (i / m) * 6.283 + u * 0.13,
      cx = M.ort.x + Math.sin(w) * M.rr,
      cy = M.ort.y + Math.cos(w) * M.rr,
      f = u * 0.75 * (i % 2 ? -1 : 1) + i,
      d = 0.33 + 0.05 * Math.sin(u * 1.9 + i);
    return [
      [cx + Math.sin(f) * d, cy + Math.cos(f) * d],
      [cx - Math.sin(f) * d, cy - Math.cos(f) * d],
    ];
  }
  // a place to stand round something, not on somebody else's
  const umOrt = (api, q, a) =>
    nahe(api.N, q.zuP[0] + api.zuf(-1, 1), q.zuP[1] + api.zuf(-1, 1), 2.6, (x, y) => api.platzFrei(x, y, a, 0.62)) ||
    q.zuP;
  // ---------------------------------------------------------------- one moment ----------------------------------------------------------------
  function mache(F, api, id, o = {}) {
    const D = DEF[id];
    if (!D) return { id, grund: 'Das gibt es nicht.' };
    const M = { id, name: o.name || D.name, phase: 'kommt', u: 0, t: 0, L: [], aus: false, dauer: D.dauer };
    const grund = D.an(M, F, api);
    if (grund || (!M.L.length && !D.sofort)) {
      for (const i of M.L) {
        const a = F.G[i];
        if (a.dann && a.dann.s && a.dann.s.wer === i) a.dann.s.wer = null;
        a.dann = null;
      }
      return Object.assign(
        { id, name: M.name, grund: 'Dafür ist gerade niemand frei.', warten: !grund },
        typeof grund === 'string' ? { grund } : grund
      );
    }
    M.takt = dt => {
      if (M.aus) return;
      const u0 = M.u;
      M.u += dt;
      M.t += dt;
      api.dt = dt;
      if (M.phase === 'kommt') {
        const h = hier(M, F).length,
          L = leute(M, F).filter(a => a.dann || (a.tun && a.tun.M === M));
        if (!L.length && !D.sofort) return M.schluss();
        // (nobody waits for ever: after half a minute they begin with who is there)
        if (D.sofort || D.bleibt || h >= L.length || (M.u > 14 && h >= L.length * 0.8) || M.u > 30) {
          M.phase = 'los';
          M.u = 0;
          if (!D.bleibt && !D.sofort && h < 1) return M.schluss();
          // whoever is too late for the dance floor stays out of it
          if (D.streng)
            for (const a of L)
              if (!da(M, a)) {
                M.L.splice(M.L.indexOf(a.i), 1);
                if (a.dann && a.dann.M === M) a.dann = null;
                if (a.tun && a.tun.M === M) api.frei(a);
              }
          if (D.los) D.los(M, F, api);
        }
        return;
      }
      M.u0 = u0;
      D.takt(M, F, api, M.u, dt);
      if (M.fertig || M.u > D.dauer) M.schluss();
    };
    M.schluss = () => {
      if (M.aus) return;
      M.aus = true;
      if (M.phase === 'los' && D.ende) D.ende(M, F, api);
      M.phase = 'aus';
      if (D.bleibt) return;
      for (const a of leute(M, F)) {
        if (a.dann && a.dann.M === M) a.dann = null;
        if (!a.tun || a.tun.M !== M) continue;
        api.pose(a, null);
        a.v = 0;
        if (a.zust === 'sitzt' || a.zust === 'setzt') {
          a.tun.M = null;
          a.tun.wichtig = false;
          a.tun.dauer = (a.zust === 'sitzt' ? a.t : 0) + api.zuf(4, 30);
        } else api.frei(a);
      }
    };
    return M;
  }
  const NAMEN = Object.fromEntries(Object.entries(DEF).map(([k, d]) => [k, d.name]));
  // fewer than that and it is no fun
  const AB = { rede: 4, polonaise: 4, foto: 3, tanz: 2, spiel: 2, rundgang: 2, staendchen: 2 };
  return { mache, NAMEN, AB, ring, frei };
})();
if (typeof window !== 'undefined') window.GBGAPROG = GBGAPROG;
