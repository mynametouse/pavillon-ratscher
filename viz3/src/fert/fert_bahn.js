// ===================== natur-fertigung 5: the program of the router (FBAHN, pure) =====================
// From a board (FBRETT.ok) to every move of the machine with its time: face the upper side, juice groove, outline, round the edge – turn the board over –
// face the lower side, cut the rest of the outline, bevel the underside. Two places on the table: in front the blank in hard jaws, behind it the turned board
// in soft ones; in the running shop both are loaded at once.
//   FBAHN.WZ              the five tools with their numbers (feeds and speeds: usual values for hard wood, assumed)
//   FBAHN.programm(B)     { B, schritte: [...], t (s), mensch (s), maschine (s), … }
//      schritt: { art: 'mensch' | 'spannen' | 'loesen' | 'zu' | 'auf' | 'wechsel' | 'bahn', id, text, t0, t, platz, seite, wz, P: [[x, y, z, v, cut]], T: […] }
//      P in millimetres from the middle of its place, z from the table; a change of tools has P in millimetres of the machine, z the spindle's nose
//   FBAHN.stelle(prog, t)  where the spindle is at that second: { i, s, k, x, y, n (nose), z (tip), cut, wz }  – metres in the machine's frame
//   FBAHN.zeiten(prog)    what takes how long, in minutes
import { FBRETT } from './fert_brett.js';
import { FFRAESE } from './fert_mod_fraese.js';
export const FBAHN = (() => {
  const { min, max, ceil, hypot, tan, PI, abs } = Math;
  const EIL = 3000, // mm/min, the fastest the machine goes
    TAUCH = 900,
    HOCH = 62; // travelling height over the table, mm
  const WZ = {
    plan: {
      nr: 1,
      name: 'Planfräser',
      mass: 'Ø 50',
      schneiden: 3,
      rpm: 14000,
      vf: 2600,
      ap: 1,
      wofuer: 'macht die Flächen eben',
    },
    schaft: {
      nr: 2,
      name: 'Spiralfräser',
      mass: 'Ø 12',
      schneiden: 2,
      rpm: 16000,
      vf: 1800,
      ap: 6,
      wofuer: 'schneidet den Umriss',
    },
    kehl: {
      nr: 3,
      name: 'Hohlkehlfräser',
      mass: 'R 6',
      schneiden: 2,
      rpm: 16000,
      vf: 1600,
      ap: 2,
      wofuer: 'zieht die Saftrille',
    },
    rund: {
      nr: 4,
      name: 'Viertelstabfräser',
      mass: 'R 6',
      schneiden: 2,
      rpm: 16000,
      vf: 1800,
      ap: 3.5,
      wofuer: 'rundet die Kante',
    },
    fase: {
      nr: 5,
      name: 'Fasenfräser',
      mass: '45°',
      schneiden: 2,
      rpm: 15000,
      vf: 1500,
      ap: 5,
      wofuer: 'schrägt die Unterseite an',
    },
  };
  const SLOT = ['plan', 'schaft', 'kehl', 'rund', 'fase'];
  // the middles of the two places, metres in the machine's frame: a stop rail of 44 mm lies between them
  const M = FFRAESE.MITTE,
    LEISTE = 0.022;
  const platz = B => {
    const R = FBRETT.roh(B);
    return [
      [M[0], M[1] + LEISTE + R.b / 2000],
      [M[0], M[1] - LEISTE - B.b / 2000],
    ];
  };
  // ---- paths: [x, y, z, feed, cutting] ----
  function planen(L, W, zs, wz) {
    const P = [],
      r = 25,
      yb = W / 2 + 8 - r,
      n = max(2, ceil((2 * yb) / 36) + 1),
      xe = L / 2 + r + 6;
    zs.forEach((z, k) => {
      let s = -1;
      P.push([-xe, -yb, P.length ? z + 4 : HOCH, EIL, 0], [-xe, -yb, z, TAUCH, 0]);
      for (let i = 0; i < n; i++) {
        const y = -yb + (2 * yb * i) / (n - 1);
        if (i) P.push([s * xe, y, z, EIL, 0]);
        s = -s;
        P.push([s * xe, y, z, wz.vf, 1]);
      }
      if (k < zs.length - 1) P.push([s * xe, yb, z + 4, EIL, 0]);
    });
    P.push([P[P.length - 1][0], P[P.length - 1][1], HOCH, EIL, 0]);
    return P;
  }
  function rille(B, oben, wz) {
    const P = [],
      U = FBRETT.umriss(B.l - 2 * B.ra, B.b - 2 * B.ra, max(10, B.ecke + 6 - B.ra), 0, 7),
      n = max(2, ceil(B.rt / wz.ap));
    P.push([U[0][0], U[0][1], HOCH, EIL, 0], [U[0][0], U[0][1], oben + 2, EIL, 0]);
    // it winds down: on the first stretch of every round it sinks to the next depth
    let vor = 0;
    for (let k = 1; k <= n + 1; k++) {
      const t = min(B.rt, (B.rt * k) / n);
      let weg = 0;
      for (let i = 1; i < U.length; i++) {
        weg += hypot(U[i][0] - U[i - 1][0], U[i][1] - U[i - 1][1]);
        P.push([U[i][0], U[i][1], oben - (weg > 60 ? t : vor + ((t - vor) * weg) / 60), wz.vf, 1]);
        if (k === n + 1 && weg > 90) break;
      }
      vor = t;
    }
    const e = P[P.length - 1];
    P.push([e[0], e[1], HOCH, EIL, 0]);
    return P;
  }
  // round the outside, clockwise seen from above: the cutter runs with the feed, the edge stays clean
  function aussen(B, zs, e, v, o = {}) {
    const P = [];
    zs.forEach((z, k) => {
      const U = FBRETT.umriss(B.l, B.b, B.ecke, Array.isArray(e) ? e[k] : e, 7).reverse(),
        an = [U[0][0] - 24, B.b / 2 + (o.weit || 26)];
      if (!k) P.push([an[0], an[1], HOCH, EIL, 0]);
      P.push([an[0], an[1], z, k ? EIL : TAUCH, 0]);
      // the corners of the blank stand further out than the cutter reaches on its curve: at every corner it first goes round square and comes back
      const eck = o.ecken && k < zs.length - (o.ecken === 2 ? 1 : 0);
      for (let i = 0; i < U.length; i++) {
        P.push([U[i][0], U[i][1], z, v, 1]);
        if (eck && i % 8 === 1 && i + 7 < U.length) {
          const a = U[i],
            c = U[i + 7],
            laengs = abs(a[1]) > abs(c[1]); // it comes along the length
          P.push([laengs ? c[0] : a[0], laengs ? a[1] : c[1], z, v, 1], [c[0], c[1], z, v, 1]);
          for (let j = i + 6; j >= i; j--) P.push([U[j][0], U[j][1], z, v, 1]);
        }
      }
      P.push([U[0][0] + 24, an[1], z, v, 0]);
    });
    const q = P[P.length - 1];
    P.push([q[0], q[1], HOCH, EIL, 0]);
    return P;
  }
  // seconds for every stretch; a change of direction costs a moment
  function dauer(P) {
    const T = [0];
    let a = null;
    for (let i = 1; i < P.length; i++) {
      const d = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]],
        l = hypot(...d);
      let t = (l / P[i][3]) * 60;
      if (l > 1e-6) {
        const u = d.map(q => q / l);
        if (!a || u[0] * a[0] + u[1] * a[1] + u[2] * a[2] < 0.7) t += 0.12;
        a = u;
      }
      T.push(T[i - 1] + t);
    }
    return T;
  }
  // from one tool to the next: into the fork, let go, up, along the rack, down, out again. Millimetres of the machine, z: the spindle's nose
  const R0 = FFRAESE.RECHEN,
    NHALT = (R0.z + 0.0065) * 1000,
    NHOCH = FFRAESE.Z0 * 1000 + HOCH + FFRAESE.LAENGE.schaft * 1000 + 6;
  function wechsel(alt, neu, von) {
    const y = R0.y * 1000,
      P = [[...von, EIL, 0]],
      xa = alt ? R0.x[WZ[alt].nr - 1] * 1000 : null,
      xn = R0.x[WZ[neu].nr - 1] * 1000;
    P.push([von[0], von[1], NHOCH, EIL, 0]);
    if (alt) {
      P.push([xa, y + 62, NHOCH, EIL, 0], [xa, y + 62, NHALT, 1500, 0], [xa, y, NHALT, 1200, 0]);
      P.push([xa, y, NHALT, 1200, 0, 'los']);
      P.push([xa, y, NHALT + 58, 1500, 0], [xn, y, NHALT + 58, EIL, 0]);
    } else P.push([xn, y, NHOCH + 20, EIL, 0], [xn, y, NHALT + 58, EIL, 0]);
    P.push(
      [xn, y, NHALT, 1500, 0],
      [xn, y, NHALT, 1500, 0, 'fest'],
      [xn, y + 62, NHALT, 1200, 0],
      [xn, y + 62, NHOCH, EIL, 0]
    );
    return P;
  }
  const HEIM = [M[0] * 1000, FFRAESE.RECHEN.y * 1000, NHOCH]; // where the spindle waits, mm of the machine
  function programm(B, o = {}) {
    const R = FBRETT.roh(B),
      T = R.dicke,
      PL = platz(B),
      S = [];
    let wz = null,
      wo = [...HEIM];
    const dazu = s => {
      s.i = S.length;
      S.push(s);
      return s;
    };
    const kehl = Object.assign({}, WZ.kehl, { mass: 'R ' + B.rr });
    const bahn = (id, seite, w, P, text, extra = {}) => {
      if (wz !== w) {
        const W = wechsel(wz, w, wo),
          t = dauer(W);
        // letting go and gripping take a breath of air
        W.forEach((q, i) => {
          if (q[5]) for (let k = i; k < t.length; k++) t[k] += 0.7;
        });
        dazu({
          art: 'wechsel',
          id: 'wechsel-' + w,
          alt: wz,
          wz: w,
          P: W,
          T: t,
          t: t[t.length - 1],
          text: `${WZ[w].name} holen`,
        });
        const e = W[W.length - 1];
        wo = [e[0], e[1], e[2]];
        wz = w;
      }
      const p = PL[seite === 'A' ? 0 : 1],
        L = FFRAESE.LAENGE[w] * 1000,
        // from the rack to the place: the way there belongs to the path
        von = [wo[0] - p[0] * 1000, wo[1] - p[1] * 1000, wo[2] - FFRAESE.Z0 * 1000 - L],
        Q = [[...von, EIL, 0], ...P],
        t = dauer(Q);
      dazu(
        Object.assign(
          { art: 'bahn', id, seite, platz: seite === 'A' ? 0 : 1, wz: w, P: Q, T: t, t: t[t.length - 1], text },
          extra
        )
      );
      const e = Q[Q.length - 1];
      wo = [e[0] + p[0] * 1000, e[1] + p[1] * 1000, e[2] + FFRAESE.Z0 * 1000 + L];
    };
    // the spindle goes back over its rack: both places are free for the hands
    const heim = id => {
      const P = [
          [...wo, EIL, 0],
          [wo[0], wo[1], NHOCH, EIL, 0],
          [...HEIM, EIL, 0],
        ],
        t = dauer(P);
      dazu({ art: 'heim', id, wz, P, T: t, t: t[t.length - 1], text: 'Spindel fährt zurück' });
      wo = [...HEIM];
    };
    const hand = (id, t, text, extra) => dazu(Object.assign({ art: 'mensch', id, t, text }, extra));
    hand('einlegen', 30, 'Rohling vorn einlegen');
    dazu({ art: 'spannen', id: 'spannen-A', platz: 0, t: 1.4, text: 'Backen schließen' });
    dazu({ art: 'zu', id: 'zu', t: 2.6, text: 'Haube zu' });
    bahn('planen-A', 'A', 'plan', planen(R.l, R.b, [T + 1, T], WZ.plan), 'Oberseite planen');
    if (B.rille) bahn('rille', 'A', 'kehl', rille(B, T, kehl), 'Saftrille');
    {
      const zs = [],
        tief = T - R.flansch;
      const n = ceil(tief / WZ.schaft.ap);
      for (let k = 1; k <= n; k++) zs.push(T - (tief * k) / n);
      bahn(
        'kontur-A',
        'A',
        'schaft',
        aussen(B, [...zs, zs[n - 1]], [...zs.map(() => 6.35), 6], WZ.schaft.vf, { ecken: 2 }),
        'Umriss schneiden'
      );
    }
    if (B.kante === 'rund') bahn('kante-A', 'A', 'rund', aussen(B, [T - 3.5, T - 6], 4, WZ.rund.vf), 'Kante runden');
    else
      bahn(
        'kante-A',
        'A',
        'fase',
        aussen(B, [T - (B.kante === 'fase' ? 3 : 1) - 2], 2, WZ.fase.vf, { weit: 34 }),
        'Kante brechen',
        { fein: true }
      );
    heim('heim-A');
    dazu({ art: 'auf', id: 'auf', t: 2.6, text: 'Haube auf' });
    dazu({ art: 'loesen', id: 'loesen-A', platz: 0, t: 1.0, text: 'Backen auf' });
    hand('wenden', 34, 'Brett wenden, hinten einlegen');
    dazu({ art: 'spannen', id: 'spannen-B', platz: 1, t: 1.4, text: 'Weiche Backen schließen' });
    dazu({ art: 'zu', id: 'zu-2', t: 2.6, text: 'Haube zu' });
    bahn('planen-B', 'B', 'plan', planen(R.l, R.b, [T - 0.75, B.h], WZ.plan), 'Unterseite planen');
    {
      const u = T - R.flansch - 0.3;
      bahn(
        'kontur-B',
        'B',
        'schaft',
        aussen(B, [(B.h + u) / 2, u], 6, WZ.schaft.vf, { ecken: 1 }),
        'Rest des Umrisses'
      );
    }
    if (B.unten === 'schweizer') {
      const w = tan((B.winkel * PI) / 180),
        e = 2,
        n = ceil(B.tief / WZ.fase.ap),
        zs = Array.from({ length: n }, (_, k) => B.h - (B.tief * (k + 1)) / n - e * w);
      bahn('schweizer', 'B', 'fase', aussen(B, zs, e, WZ.fase.vf, { weit: 34 }), 'Schweizer Kante');
    } else if (B.unten === 'rund')
      bahn('kante-B', 'B', 'rund', aussen(B, [B.h - 3.5, B.h - 6], 4, WZ.rund.vf), 'Unterkante runden');
    else
      bahn('kante-B', 'B', 'fase', aussen(B, [B.h - 3 - 2], 2, WZ.fase.vf, { weit: 34 }), 'Unterkante brechen', {
        fein: true,
      });
    heim('heim');
    dazu({ art: 'auf', id: 'auf-2', t: 2.6, text: 'Haube auf' });
    dazu({ art: 'loesen', id: 'loesen-B', platz: 1, t: 1.0, text: 'Backen auf' });
    hand('entnehmen', 20, 'Fertig gefrästes Brett herausnehmen');
    let t = 0;
    for (const s of S) {
      s.t0 = t;
      t += s.t;
    }
    const mensch = S.filter(s => s.art === 'mensch').reduce((a, s) => a + s.t, 0);
    return { B, R, platz: PL, schritte: S, t, mensch, maschine: t - mensch, zwei: !!o.zwei };
  }
  // ---- where everything is at a second ----
  function stelle(prog, t, out = {}) {
    const S = prog.schritte;
    let a = 0,
      b = S.length - 1;
    t = max(0, min(prog.t, t));
    while (a < b) {
      const m = (a + b + 1) >> 1;
      if (S[m].t0 <= t) a = m;
      else b = m - 1;
    }
    const s = S[a],
      u = t - s.t0;
    out.i = a;
    out.s = s;
    out.u = u;
    out.anteil = s.t > 0 ? min(1, u / s.t) : 1;
    out.cut = 0;
    out.wz = wzVor(prog, a);
    if (s.P) {
      let i = 0,
        j = s.T.length - 1;
      while (i < j) {
        const m = (i + j + 1) >> 1;
        if (s.T[m] <= u) i = m;
        else j = m - 1;
      }
      const k = min(s.P.length - 1, i + 1),
        P0 = s.P[i],
        P1 = s.P[k],
        d = s.T[k] - s.T[i],
        w = d > 1e-9 ? min(1, (u - s.T[i]) / d) : 1;
      out.k = i;
      out.w = w;
      const x = P0[0] + (P1[0] - P0[0]) * w,
        y = P0[1] + (P1[1] - P0[1]) * w,
        z = P0[2] + (P1[2] - P0[2]) * w;
      if (s.art === 'bahn') {
        const p = prog.platz[s.platz];
        out.x = p[0] + x / 1000;
        out.y = p[1] + y / 1000;
        out.z = z / 1000;
        out.n = FFRAESE.Z0 + z / 1000 + FFRAESE.LAENGE[s.wz];
        out.cut = P1[4] && w < 1 ? 1 : 0;
        out.wz = s.wz;
      } else {
        out.x = x / 1000;
        out.y = y / 1000;
        out.n = z / 1000;
        if (s.art === 'wechsel') {
          // what hangs in the spindle: the old one until it is let go, nothing, the new one once it is gripped
          const los = s.P.findIndex(q => q[5] === 'los'),
            fest = s.P.findIndex(q => q[5] === 'fest');
          out.wz = i >= fest ? s.wz : s.alt && i < los ? s.alt : null;
        } else out.wz = s.wz;
        out.z = out.n - FFRAESE.Z0 - (out.wz ? FFRAESE.LAENGE[out.wz] : 0);
      }
    } else {
      // it rests where the last path ended
      const q = ruhe(prog, a);
      out.x = q[0];
      out.y = q[1];
      out.n = q[2];
      out.k = 0;
      out.w = out.anteil;
      out.z = out.n - FFRAESE.Z0 - (out.wz ? FFRAESE.LAENGE[out.wz] : 0);
    }
    return out;
  }
  function wzVor(prog, i) {
    for (let k = i; k >= 0; k--)
      if (prog.schritte[k].wz && (k < i || prog.schritte[k].art !== 'wechsel')) return prog.schritte[k].wz;
    return null;
  }
  function ruhe(prog, i) {
    for (let k = i; k >= 0; k--) {
      const s = prog.schritte[k];
      if (!s.P) continue;
      const e = s.P[s.P.length - 1];
      if (s.art !== 'bahn') return [e[0] / 1000, e[1] / 1000, e[2] / 1000];
      const p = prog.platz[s.platz];
      return [p[0] + e[0] / 1000, p[1] + e[1] / 1000, FFRAESE.Z0 + e[2] / 1000 + FFRAESE.LAENGE[s.wz]];
    }
    return [M[0], M[1] - 0.28, NHOCH / 1000];
  }
  // minutes: what one waits for, what the hands do, what takes how long
  function zeiten(prog) {
    const z = { mensch: prog.mensch / 60, maschine: prog.maschine / 60, wechsel: 0, fraesen: 0, wege: 0, je: {} };
    for (const s of prog.schritte) {
      if (s.art === 'wechsel') z.wechsel += s.t / 60;
      if (s.art !== 'bahn') continue;
      let c = 0;
      for (let i = 1; i < s.P.length; i++) if (s.P[i][4]) c += s.T[i] - s.T[i - 1];
      z.fraesen += c / 60;
      z.wege += (s.t - c) / 60;
      z.je[s.id] = s.t / 60;
    }
    return z;
  }
  // the tools a board needs, in the order they come
  const werkzeuge = prog => {
    const L = [];
    for (const s of prog.schritte) if (s.art === 'bahn' && !L.includes(s.wz)) L.push(s.wz);
    return L;
  };
  // metres the tools cut
  const meter = prog => {
    let m = 0;
    for (const s of prog.schritte)
      if (s.art === 'bahn')
        for (let i = 1; i < s.P.length; i++)
          if (s.P[i][4]) m += hypot(s.P[i][0] - s.P[i - 1][0], s.P[i][1] - s.P[i - 1][1]);
    return m / 1000;
  };
  return { WZ, SLOT, EIL, HOCH, platz, programm, stelle, zeiten, werkzeuge, meter, dauer, NHOCH, LEISTE };
})();
