// ===================== natur-gaeste 1b: how they come and how they go home (GBGAANREISE, pure) =====================
// Whoever lives in the village comes on foot or by bicycle, the others by car: along the lane, slowly past the ones already parked, to the edge of it, engine off, doors.
// They leave as they came – with their lights on when it is late. No place left: the car stays in the village and they walk.
//   W.strasse = { L: [[x, y] …] the lane's middle, in the direction one drives; b: its width; plaetze: [{ s, o }] places to park: metres along L, metres to the right (− left);
//                 raeder: [{ x, y, az, s }] for bicycles; fuss: [x, y] where walkers come into sight; mitte: how far to the right of the middle one drives;
//                 further, worked out by gb_gaeste_ort.js: naechste: the places are sorted by how near the gate is, sack: a dead end, one car at a time; rueck: out of it backwards; links }
//   GBGAANREISE.plane(F, api)      who comes how → F.autos [{ nr, typ, rnd, rad, x, y, az, v, lenk, zust: 'fern' | 'kommt' | 'steht' | 'faehrt' | 'weg', leute: [i …] }]
//   GBGAANREISE.takt(F, dt, api)   one step of them all
//   GBGAANREISE.sitz(A, i, N, kind)  the seat of the i-th one in a car: { x, y, yaw, h, zuP: where one stands beside the door }
import { GBGANETZ as NZ } from './gb_gaeste_netz.js';
export const GBGAANREISE = (() => {
  const { RAD, clamp, azVon, dreh, nahe } = NZ;
  const LANG = 4.4, // a car, as far as the people round it are concerned
    BREIT = 1.8;
  const KLEIN = ['kompakt', 'klein', 'mini', 'elektro', 'kompakt', 'limo'],
    GROSS = ['kombi', 'suv', 'hochdach', 'kombi'];
  function linie(P) {
    const S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P, S, lang: S[S.length - 1] };
  }
  // s metres along the line, o metres to its right: { x, y, az: where the line goes }
  function auf(L, s, o = 0) {
    const { P, S } = L;
    let i = 1;
    while (i < P.length - 1 && S[i] < s) i++;
    const a = P[i - 1],
      b = P[i],
      l = S[i] - S[i - 1] || 1e-6,
      t = (s - S[i - 1]) / l,
      dx = (b[0] - a[0]) / l,
      dy = (b[1] - a[1]) / l;
    return { x: a[0] + dx * l * t + dy * o, y: a[1] + dy * l * t - dx * o, az: azVon(dx || 1e-9, dy) };
  }
  // metres along the line of the point nearest to x, y
  function bei(L, x, y) {
    let bs = 0,
      bd = 1e9;
    for (let i = 1; i < L.P.length; i++) {
      const a = L.P[i - 1],
        b = L.P[i],
        l = L.S[i] - L.S[i - 1] || 1e-6,
        t = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (l * l), 0, 1),
        d = Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y);
      if (d < bd) {
        bd = d;
        bs = L.S[i - 1] + t * l;
      }
    }
    return { s: bs, d: bd };
  }
  const weich = t => {
    const u = clamp(t, 0, 1);
    return u * u * (3 - 2 * u);
  };
  // along [[s, o] …], from one to the next in a soft curve
  function bahn(B, s) {
    let i = 1;
    while (i < B.length - 1 && B[i][0] < s) i++;
    return B[i - 1][1] + (B[i][1] - B[i - 1][1]) * weich((s - B[i - 1][0]) / Math.max(0.1, B[i][0] - B[i - 1][0]));
  }
  // how far to the right it drives at s: pulls over in the last metres before its place, out of it in the first ones after
  // (kurz: in and out between others that stand there)
  const seite = (A, s) => {
    if (A.hin) return bahn(A.zust === 'faehrt' ? A.fort : A.hin, s);
    const W = A.rad ? 5 : A.kurz ? 7 : 9;
    if (A.zust === 'faehrt') return A.o + (A.oF - A.o) * weich((A.rueck ? A.S - s : s - A.S) / W);
    return A.oF + (A.o - A.oF) * weich((s - (A.S - W)) / W);
  };
  function stelle(A, L) {
    const e = 0.4,
      p = auf(L, A.s, seite(A, A.s)),
      v = auf(L, Math.min(L.lang, A.s + e), seite(A, Math.min(L.lang, A.s + e)));
    A.x = p.x;
    A.y = p.y;
    const dx = v.x - p.x,
      dy = v.y - p.y,
      az = Math.hypot(dx, dy) > 0.05 ? azVon(dx || 1e-9, dy) : p.az;
    A.lenk = A.az === undefined ? 0 : A.lenk * 0.8 + clamp(dreh(A.az, az) * 3, -32, 32) * 0.2;
    A.az = az;
  }
  // the place of a parked car: so that the people walk round it (gg/gg_gaeste.js closes these for the whole party)
  const kasten = (L, p) => {
    const q = auf(L, p.s, p.o);
    return NZ.ecken(q.x, q.y, q.az, LANG + 0.1, BREIT + 0.1);
  };
  // the i-th of those in a car: where he sits, and where he stands when he has got out (0 the driver, 1 beside him, 2 behind him, 3 behind that one)
  function sitz(A, i, N, kind = false) {
    const j = A.sitze ? A.sitze[i] : i,
      f = A.az * RAD,
      u = j < 2 ? 0.25 : -0.7,
      z = (j % 2 ? 1 : -1) * (N.W.strasse && N.W.strasse.links ? -1 : 1), // (the driver sits towards the middle of the street)
      r = z * 0.38,
      a = (kind && A.sitze && j === 2 ? -z : z) * 1.32, // (a child gets out on the side of the kerb)
      ort = v => [A.x + Math.sin(f) * u + Math.cos(f) * v, A.y + Math.cos(f) * u - Math.sin(f) * v],
      [x, y] = ort(r),
      t = ort(a);
    return { x, y, yaw: A.az, h: 0.38, auto: A.nr, zuP: nahe(N, t[0], t[1], 1.4) || nahe(N, A.x, A.y, 4) || t };
  }
  function plane(F, api) {
    const St = F.N.W.strasse,
      { R, wahl } = api,
      gruppen = 1 + Math.max(...F.G.map(q => q.gruppe));
    F.autos = [];
    F.wie = [];
    if (!St) return;
    const L = (F.strasse = linie(St.L)),
      oF = St.mitte ?? 0.2,
      frei = (St.plaetze || []).slice(),
      staender = (St.raeder || []).slice();
    for (let g = 0; g < gruppen; g++) {
      const T = F.G.filter(q => q.gruppe === g),
        kind = T.some(q => q.kind),
        dorf = /^dorf_|_rb$/.test(T[0].fig),
        schwer = T.some(q => ['zelt', 'getraenke', 'torte', 'kuchen'].includes(q.bringt));
      let wie = dorf && !F.D.bett ? 'fuss' : 'auto';
      if (dorf && !F.D.bett && !kind && !schwer && T.length <= 2 && staender.length >= T.length && R() < 0.6)
        wie = 'rad';
      if (wie === 'auto' && !frei.length) {
        wie = 'fuss';
        F.mess.parken.ohne++;
      }
      F.wie[g] = wie;
      if (wie === 'auto') {
        const p = frei.shift(),
          typ = wahl(T.length > 2 || kind || T.some(q => q.bringt === 'zelt') ? GROSS : KLEIN);
        const A = { nr: F.autos.length, typ, rnd: R(), rad: false, g, leute: T.map(q => q.i), raus: 0, drin: [], S: p.s, o: p.o, oF, s: 0, v: 0, vmax: 5.6, zust: 'fern', t: 0, ab: T[0].ab, lenk: 0 }; // prettier-ignore
        // (children sit in the back, behind the empty seat first)
        if (St.naechste && T.some(q => q.kind)) {
          const vorn = [0, 1, 2, 3],
            hinten = [3, 2, 1, 0];
          A.sitze = [];
          for (const [k, q] of [...T.entries()].sort((a, b) => !!a[1].kind - !!b[1].kind)) {
            const j = (q.kind ? hinten : vorn).find(v => !A.sitze.includes(v)) ?? 3;
            A.sitze[k] = j;
          }
        }
        F.autos.push(A);
        for (const q of T) {
          q.auto = A.nr;
          q.zust = 'drin';
          q.drin = 'auto';
        }
        F.mess.parken.autos++;
      } else if (wie === 'rad')
        T.forEach((q, k) => {
          const p = staender.shift(),
            A = { nr: F.autos.length, typ: 'rad', rnd: R(), rad: true, g, leute: [q.i], raus: 0, drin: [], S: p.s, o: p.o, oF: oF + 0.5 - 0.9 * (k % 2), azP: p.az, s: 0, v: 0, vmax: 4.1, zust: 'fern', t: 0, ab: q.ab + k * 1.2, lenk: 0 }; // prettier-ignore
          if (p.spur !== undefined) A.spurO = p.spur;
          F.autos.push(A);
          q.auto = A.nr;
          q.zust = 'drin';
          q.drin = 'auto';
        });
    }
    // of the nearest places whoever comes first takes the one farthest along: nobody has to pull in through another
    if (St.naechste) {
      const A = F.autos.filter(q => !q.rad).sort((a, b) => a.ab - b.ab),
        p = A.map(q => ({ s: q.S, o: q.o })).sort((a, b) => b.s - a.s);
      A.forEach((q, i) => Object.assign(q, { S: p[i].s, o: p[i].o, kurz: true, spur: St.rueck != null }));
      for (const q of F.autos) if (q.rad) hinterher(q, A, L);
      if (frei.length) NZ.oeffne(F.N, frei.map(q => kasten(L, q))); // prettier-ignore
    }
  }
  // a bicycle gets to the fence through a gap between the cars that park there, and out again through the next one
  function hinterher(A, autos, L) {
    const Q = autos.filter(q => q.o * A.o > 0 && Math.abs(A.o) > Math.abs(q.o)).sort((a, b) => a.S - b.S),
      e = LANG / 2 + 0.6,
      // the open stretches of the row; m: the middle of the five metres it takes to cross it, the narrow part of them is two metres long
      M = [];
    let s0 = -1e3;
    for (const q of [...Q, { S: 2e3 }]) {
      if (q.S - e - s0 > 2.1) M.push([s0 + 1.05, q.S - e - 1.05]);
      s0 = Math.max(s0, q.S + e);
    }
    const W = 2.5,
      r = A.spurO ?? A.o,
      vor = Math.max(...M.map(([a, b]) => Math.min(b, A.S - W)).filter((m, i) => m >= M[i][0])),
      nach = Math.min(...M.map(([a, b]) => Math.max(a, A.S + W)).filter((m, i) => m <= M[i][1]));
    const weg = (m, z) =>
      Math.abs(m - A.S) < W + 2.5
        ? [[m - z * W, A.oF], [m + z * W, A.o], [A.S + z * 0.01, A.o]] // prettier-ignore
        : [[m - z * W, A.oF], [m + z * W, r], [A.S - z * 2, r], [A.S, A.o]]; // prettier-ignore
    A.hin = weg(clamp(vor, W, L.lang), 1);
    A.fort = weg(clamp(nach, 0, L.lang - W), -1).reverse();
  }
  // is anybody in front of it? (a box as wide as the car and a hand's breadth, as long as it needs to stop)
  function imWeg(F, A, api) {
    const f = (A.rueck ? A.az + 180 : A.az) * RAD,
      sx = Math.sin(f),
      sy = Math.cos(f),
      h = A.rad ? 0.45 : BREIT / 2 + 0.3,
      vorn = A.rad ? 0.9 : LANG / 2,
      weit = vorn + 1 + A.v * 0.9 + (A.v * A.v) / 5;
    const L = F.wirt ? F.G.concat([Object.assign({ wirt: true }, F.wirt)]) : F.G;
    for (const b of L) {
      if (!b.wirt && (!api.da(b) || b.auto === A.nr)) continue;
      const dx = b.x - A.x,
        dy = b.y - A.y,
        u = dx * sx + dy * sy,
        v = dx * sy - dy * sx;
      if (u > 0 && u < weit && Math.abs(v) < h + 0.21) return true;
    }
    return false;
  }
  function takt(F, dt, api) {
    if (!F.autos.length) return;
    const L = F.strasse,
      sack = F.N.W.strasse.sack,
      kehre = (F.N.W.strasse.kehre || 0) - LANG - 2,
      // in a dead end there is no passing: whoever leaves has it to himself until he has come by again – or one follows close behind, so that all of them are
      // in the loop at its end at the same time –, whoever comes waits for him
      faehrtWer = A =>
        sack &&
        F.autos.some(
          B =>
            B !== A &&
            !B.rad &&
            (B.zust === 'faehrt'
              ? A.zust === 'fern' ||
                (B.rueck ? B.s > A.s - 8 : B.s < L.lang - A.s + 5 && !(B.s > A.s && B.s - A.s < kehre))
              : B.zust === 'kommt' && A.zust !== 'fern')
        );
    for (const A of F.autos) {
      A.t += dt;
      if (A.zust === 'weg') continue;
      if (A.zust === 'fern') {
        // one after the other: the lane behind it is clear
        if (F.min < A.ab || F.autos.some(B => B !== A && B.zust === 'kommt' && B.s < (A.rad ? 6 : 14)) || (!A.rad && faehrtWer(A))) continue; // prettier-ignore
        A.zust = 'kommt';
        A.v = A.vmax;
        A.s = 0.5;
        A.t = 0;
        stelle(A, L);
        F.E.push({ art: A.rad ? 'klingel' : 'motor', x: A.x, y: A.y, auto: A.nr });
        if (A.rad) mitfahren(F, A);
        continue;
      }
      if (A.zust === 'kommt' || A.zust === 'faehrt') {
        const rest = (A.zust === 'kommt' ? A.S : L.lang) - A.s;
        let v = A.zust === 'kommt' ? Math.min(A.vmax, Math.sqrt(Math.max(0, 3.2 * rest)) + 0.12) : A.rueck ? 2.4 : A.vmax * 0.85; // prettier-ignore
        if (imWeg(F, A, api)) v = 0;
        for (const B of F.autos) {
          if (B === A || (B.zust !== 'kommt' && B.zust !== 'faehrt')) continue;
          const d = B.s - A.s;
          if (d > 0 && d < (A.rad && B.rad ? 2.6 : 8)) v = Math.min(v, d < (A.rad && B.rad ? 1.8 : 6) ? 0 : B.v * 0.9);
        }
        A.v += clamp(v - A.v, -4.5 * dt, 1.7 * dt);
        A.s += Math.max(0, A.v) * dt * (A.rueck ? -1 : 1);
        stelle(A, L);
        if (A.rad) mitfahren(F, A);
        if (A.zust === 'kommt' && rest < 0.12) {
          A.zust = 'steht';
          A.v = 0;
          A.t = 0;
          if (A.rad) {
            if (A.azP !== undefined) A.az = A.azP;
            const a = F.G[A.leute[0]];
            a.zust = 'steht';
            a.tun = null;
            a.pose = null;
            const p = nahe(F.N, A.x + Math.cos(A.az * RAD) * 0.6, A.y - Math.sin(A.az * RAD) * 0.6, 2, (x, y) => api.platzFrei0(x, y, a, 0.5)); // prettier-ignore
            if (p) [a.x, a.y] = p;
            A.raus = 1;
            F.mess.kommt++;
            api.naechstes(a);
          } else F.E.push({ art: 'tuer', x: A.x, y: A.y, auto: A.nr });
        }
        if (A.zust === 'faehrt' && (A.rueck ? A.s <= 0.4 : A.s >= L.lang - 0.4)) {
          A.zust = 'weg';
          for (const i of A.leute) {
            const a = F.G[i];
            a.zust = 'weg';
            a.drin = null;
            F.mess.geht++;
          }
        }
        continue;
      }
      // it stands: they get out, one after the other – and later in again
      if (A.raus < A.leute.length) {
        if (A.t > 0.7 + A.raus * 0.9) {
          const a = F.G[A.leute[A.raus]],
            s = sitz(A, A.raus, F.N, a.kind);
          if (!api.platzFrei0(s.zuP[0], s.zuP[1], a, 0.5)) continue;
          A.raus++;
          a.drin = null;
          a.x = s.x;
          a.y = s.y;
          a.az = s.yaw;
          a.sitz = 1;
          a.zust = 'auf';
          a.t = 0.06;
          a.tun = { art: 'aussteigen', s, ziel: s.zuP, dauer: 0, wichtig: true };
          F.mess.kommt++;
          if (A.raus === A.leute.length) F.E.push({ art: 'tuer', x: A.x, y: A.y, auto: A.nr });
        }
      } else if (A.drin.length >= A.leute.length && A.t > 1.2 && !A.rad) {
        // (a look over the shoulder: nobody comes along the lane)
        if (F.autos.some(B => B !== A && (B.zust === 'kommt' || B.zust === 'faehrt') && B.s > A.s - 17 && B.s < A.s + 8) || faehrtWer(A)) continue; // prettier-ignore
        A.zust = 'faehrt';
        A.rueck = !!A.spur;
        A.t = 0;
        F.E.push({ art: 'motor', x: A.x, y: A.y, auto: A.nr });
      }
    }
  }
  // the one on the bicycle is where the bicycle is
  function mitfahren(F, A) {
    const a = F.G[A.leute[0]];
    a.drin = null;
    a.zust = 'faehrt';
    a.pose = 'rad';
    a.x = A.x;
    a.y = A.y;
    a.az = A.az;
    a.v = A.v;
  }
  // he is in: when the last one is, it goes
  function eingestiegen(F, a) {
    const A = F.autos[a.auto];
    A.drin.push(a.i);
    A.t = 0;
    a.traegt = null;
    if (A.rad) {
      A.zust = 'faehrt';
      mitfahren(F, A);
    } else {
      a.zust = 'drin';
      a.drin = 'auto';
      F.E.push({ art: 'tuer', x: A.x, y: A.y, auto: A.nr });
    }
  }
  return { LANG, BREIT, linie, auf, bei, kasten, sitz, plane, takt, eingestiegen };
})();
if (typeof window !== 'undefined') window.GBGAANREISE = GBGAANREISE;
