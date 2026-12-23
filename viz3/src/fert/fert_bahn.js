// ===================== natur-fertigung 5: the program of the gantry router (FBAHN, pure) =====================
// From a board (FBRETT.ok) to every move of the machine with its time (V27c, after a real bench router with a tool changer): run to the reference switches, the
// blank by hand into the corner of the stop, its measures typed in (or felt with the probe), face the upper side, juice groove, upper edge – the spindle waits
// at the back, one turns the board over in the same corner – face the lower side to measure, the bevel below. No outline is cut: length and width come from
// the saw. Every number of the machine stands in fert_mass.js.
//   FBAHN.WZ              the tools with their numbers (feeds and speeds: usual values for hard wood, assumed)
//   FBAHN.programm(B, { mass: 'tippen' | 'taster', arm })     { B, R, schritte: [...], t, mensch, maschine, einmal (s), … }   arm: an arm serves it, no hands
//      schritt: { art: 'start' | 'mensch' | 'eingeben' | 'spannen' | 'loesen' | 'wechsel' | 'bahn' | 'heim', id, text, tun, t0, t, seite, wz, P: [[x, y, z, v, cut, mark, wood]], T: […] }
//      P of a 'bahn' in millimetres from the middle of the board (x along it, to the front; y across it, to the right of the one who stands before it), z of the tip
//      over the table; else in millimetres of the machine, z the spindle's nose. hand: true – done by one's own hands. mark: 'heb' 'los' 'fest' 'tast' 'senk' 'ref'
//   FBAHN.stelle(prog, t)  where everything is at that second: { i, s, k, x, y, n (nose), z (tip), cut, wz, absaug, luft, rpm }  – metres in the machine's frame
//   FBAHN.zeiten(prog)     what takes how long, in minutes        .leistung(w, A, vf)   what a cut of A mm² needs at the spindle, W
import { FBRETT } from './fert_brett.js';
import { FMASS } from './fert_mass.js';
export const FBAHN = (() => {
  const { min, max, ceil, hypot, tan, PI, abs, sqrt } = Math;
  const M = FMASS,
    EIL = M.EIL, // mm/min, the fastest an axis goes; up and down it is M.EILZ
    TAUCH = 900,
    FEIN = 0.5, // mm left for the last pass over a face
    KC = 120; // N/mm²: what end-grain oak sets against the edge at chips of a tenth of a millimetre (assumed, on the safe side)
  // nr: its place in the magazine; r: half its width; schnitt: the largest section of wood it takes at once, mm²
  const WZ = {
    plan: {
      nr: M.NR.plan,
      name: 'Planfräser',
      mass: 'Ø 30',
      r: 15,
      schaft: 8,
      schneiden: 3,
      rpm: 14000,
      vf: 3000,
      ap: 1,
      ae: 18, // from lane to lane: they overlap by 40 %
      schnitt: 18,
      wofuer: 'macht die Flächen eben',
    },
    kehl: {
      nr: M.NR.kehl,
      name: 'Hohlkehlfräser',
      mass: 'R 6',
      r: 6,
      schaft: 8,
      schneiden: 2,
      rpm: 16000,
      vf: 1800,
      ap: 2,
      schnitt: 22,
      wofuer: 'zieht die Saftrille',
    },
    fase: {
      nr: M.NR.fase,
      name: 'Fasenfräser',
      mass: '45°',
      r: 14,
      schaft: 8,
      schneiden: 2,
      rpm: 15000,
      vf: 2200,
      ap: 5,
      schnitt: 36,
      wofuer: 'fast Kanten an, fräst die Schweizer Kante',
    },
    rund: {
      nr: M.NR.rund,
      name: 'Viertelstabfräser',
      mass: 'R 6',
      r: 10,
      schaft: 8,
      schneiden: 2,
      rpm: 16000,
      vf: 1800,
      ap: 3.5,
      schnitt: 8,
      wofuer: 'rundet die Kante',
    },
    // V28: „soll künftig die Fräse machen“ – the sides, which the table saw trims today
    kontur: {
      nr: M.NR.kontur,
      name: 'Schaftfräser',
      mass: 'Ø 8',
      r: 4,
      schaft: 8,
      schneiden: 2,
      rpm: 18000,
      vf: 1500,
      ap: 24,
      schnitt: 72,
      wofuer: 'macht die Seiten gerade',
    },
    taster: {
      nr: M.NR.taster,
      name: 'Funk-Taster',
      mass: 'Kugel Ø 5',
      r: 2.5,
      schaft: 8,
      schneiden: 0,
      rpm: 0,
      vf: 480,
      ap: 0,
      schnitt: 0,
      wofuer: 'tastet Kanten und Oberfläche an',
    },
  };
  const SLOT = ['plan', 'kehl', 'fase', 'rund', 'kontur', 'taster'];
  // what a cut asks of the spindle in watts: the section of wood times the way it goes in a minute times the force it takes
  const leistung = (w, A = WZ[w].schnitt, vf = WZ[w].vf) => (A * vf * KC) / 6e4;
  // the middle of the board, metres in the machine's frame: both sides lie in the same corner – first with the rough edges of the block, turned over with the
  // trimmed ones (V28: what still stands over is higher than the stop then)
  const platz = (B, R = FBRETT.roh(B)) => [M.platz(R.l, R.b), M.platz(B.l, B.b)];
  const UNTEN = 12.8; // so high over the table the one that trims stops: stop and clamps are 12 mm high
  // in front and at the left, where the stop is, the axes have hardly any way left beyond the wood: so far every path may go there
  const VORN = 10,
    HINTEN = 18;
  // travelling: the tip stays so far above the table that the bristles hang free over the blank
  // (a long cutter not higher than the box goes: with the thickest board it still passes a finger's breadth over it)
  const hoch = (B, w) => min(FBRETT.roh(B).h + 24, mm(M.WEG.z[1] - M.Z0) - 3 - (w ? mm(M.LAENGE[w]) : 0));
  // ---- paths: [x, y, z, feed, cutting, mark, height of the wood under the bristles] ----
  // lanes along the board, from the right to the left (there stands the length sensor one comes from), the next pass the same way back
  function planen(B, R, z0, zs, wz) {
    const P = [],
      L = [],
      yb = R.b / 2 + 2 - wz.r,
      n = max(2, ceil((2 * yb) / wz.ae - 1e-6) + 1),
      xh = -R.l / 2 - HINTEN,
      xv = R.l / 2 + VORN,
      H = hoch(B);
    let hinten = true,
      holz = z0;
    P.push([xh, yb, H, EIL, 0, '', holz], [xh, yb, zs[0], TAUCH, 0, '', holz]);
    zs.forEach((z, k) => {
      const s = k % 2 ? -1 : 1;
      if (k) {
        const q = P[P.length - 1];
        P.push([q[0], q[1], z, TAUCH, 1, '', holz]);
      }
      for (let i = 0; i < n; i++) {
        const y = s * (yb - (2 * yb * i) / (n - 1));
        L.push(P.length);
        if (i) P.push([hinten ? xh : xv, y, z, wz.vf, 1, '', holz]);
        hinten = !hinten;
        P.push([hinten ? xh : xv, y, z, wz.vf, 1, '', holz]);
      }
      holz = z;
    });
    const e = P[P.length - 1];
    P.push([e[0], e[1], H, EIL, 0, '', holz]);
    return Object.assign(P, { runden: L, zuege: zs.length });
  }
  function rille(B, oben, wz) {
    const P = [],
      L = [],
      U = FBRETT.umriss(B.l - 2 * B.ra, B.b - 2 * B.ra, max(10, B.ecke + 6 - B.ra), 0, 7),
      n = max(2, ceil(B.rt / wz.ap)),
      H = hoch(B);
    P.push([U[0][0], U[0][1], H, EIL, 0], [U[0][0], U[0][1], oben + 2, EIL, 0]);
    // it winds down: on the first stretch of every round it sinks to the next depth
    let vor = 0;
    for (let k = 1; k <= n + 1; k++) {
      const t = min(B.rt, (B.rt * k) / n);
      let weg = 0;
      if (k <= n) L.push(P.length);
      for (let i = 1; i < U.length; i++) {
        weg += hypot(U[i][0] - U[i - 1][0], U[i][1] - U[i - 1][1]);
        P.push([U[i][0], U[i][1], oben - (weg > 60 ? t : vor + ((t - vor) * weg) / 60), wz.vf, 1]);
        if (k === n + 1 && weg > 90) break;
      }
      vor = t;
    }
    const e = P[P.length - 1];
    P.push([e[0], e[1], H, EIL, 0]);
    return Object.assign(P, { runden: L });
  }
  // round the outside, clockwise seen from above: the cutter runs with the feed, the edge stays clean. It comes and goes at the right, where there is room.
  // Z: [[how far the axis stands outside the outline (negative: over the board), height of the tip] …]
  function aussen(B, Z, v, w) {
    const P = [],
      L = [],
      H = hoch(B, w),
      an = B.b / 2 + 32;
    Z.forEach(([e, z], k) => {
      const U = FBRETT.umriss(B.l, B.b, B.ecke, e, 7).reverse();
      if (!k) P.push([U[0][0] - 24, an, H, EIL, 0]);
      L.push(P.length);
      P.push([U[0][0] - 24, an, z, k ? EIL : TAUCH, 0]);
      for (const q of U) P.push([q[0], q[1], z, v, 1]);
      P.push([U[0][0] + 24, an, z, v, 0]);
    });
    const q = P[P.length - 1];
    P.push([q[0], q[1], H, EIL, 0]);
    return Object.assign(P, { runden: L });
  }
  // V28, trimming: down the side in as many rounds as the wood asks for, then once more all the way down, a shaving, so that the side is smooth
  function besaeumen(h, unten, breit, wz) {
    const tief = h - unten,
      n = max(1, ceil((tief * breit) / wz.schnitt - 1e-6)),
      Z = [];
    for (let k = 1; k <= n; k++) Z.push([wz.r + 0.3, h - (tief * k) / n]);
    Z.push([wz.r, unten]);
    return Z;
  }
  // a bevel of the height `tief` at the upper edge of what lies at h: rounds that take about the same amount of wood each (it grows with the square of the depth),
  // the last one a shaving. Where the bevel is wider than the cutter's edge it is cut in two tracks along the same slope, the upper one first
  function schraege(h, tief, winkel, wz) {
    const w = tan((winkel * PI) / 180),
      n = max(1, ceil((tief * tief) / w / 2 / wz.schnitt)),
      T = tief > 4 ? [...Array.from({ length: n }, (_, k) => (tief - 0.3) * sqrt((k + 1) / n)), tief] : [tief],
      Z = [];
    for (const t of T) {
      const innen = t / w - (wz.r - 1);
      if (t / w > wz.r - 2.5) Z.push([-innen, h - t + innen * w]);
      Z.push([2, h - t - 2 * w]);
    }
    return Z;
  }
  // the probe: front, left, right, back, then the top. The ball first touches quickly, goes back a hair and touches once more slowly
  function tasten(B) {
    const R = FBRETT.roh(B),
      H = R.h + 14,
      z = min(20, R.h - 5),
      r = WZ.taster.r,
      L = R.l / 2,
      W = R.b / 2,
      P = [];
    const kante = (x, y, dx, dy, weit) => {
      // from outside against an edge; dx, dy: the way in; weit: how far outside it goes down
      const a = [x - dx * (r + weit), y - dy * (r + weit)],
        b = [x - dx * r, y - dy * r],
        c = [x - dx * (r + 2), y - dy * (r + 2)];
      P.push([...a, H, EIL, 0], [...a, z, 1500, 0], [...b, z, 480, 0, 'tast'], [...c, z, 480, 0]);
      P.push([...b, z, 90, 0, 'tast'], [...a, z, 1500, 0], [...a, H, EIL, 0]);
    };
    kante(L, -W * 0.3, -1, 0, 7);
    kante(L * 0.4, -W, 0, 1, 7);
    kante(L * 0.1, W, 0, -1, 8);
    kante(-L, W * 0.3, 1, 0, 8);
    P.push([0, 0, H, EIL, 0], [0, 0, R.h, 480, 0, 'tast'], [0, 0, R.h + 2, 480, 0]);
    P.push([0, 0, R.h, 90, 0, 'tast'], [0, 0, H, 1500, 0]);
    return P;
  }
  // what a breath of air, a grip takes; the motor needs a while to stop and to come up again
  const PAUSE = { halt: 0.5, heb: 0.4, los: 0.6, fest: 0.6, senk: 0.4 },
    AUSLAUF = 2.5,
    HOCHLAUF = 2;
  // seconds for every stretch: a rapid move takes as long as its slowest axis, a change of direction costs a moment
  function dauer(P) {
    const T = [0];
    let a = null;
    for (let i = 1; i < P.length; i++) {
      const d = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]],
        l = hypot(...d),
        v = P[i][3];
      let t = max(
        v < EIL ? (l / v) * 60 : 0,
        (max(abs(d[0]), abs(d[1])) / EIL) * 60,
        (hypot(d[0], d[1]) / 7200) * 60, // both axes at once: 120 mm/s at most
        (abs(d[2]) / M.EILZ) * 60
      );
      if (l > 1e-6) {
        const u = d.map(q => q / l);
        if (!a || u[0] * a[0] + u[1] * a[1] + u[2] * a[2] < 0.7) t += 0.12;
        a = u;
      } else t += PAUSE[P[i][5]] || 0;
      T.push(T[i - 1] + t);
    }
    return T;
  }
  // ---- changing tools: millimetres of the machine, z: the spindle's nose ----
  const mm = v => v * 1000,
    MAG = M.MAG,
    GREIF = mm(M.GREIF),
    OBEN = mm(M.WEG.z[1]) - 2,
    // without a holder the nose passes over the cones of the others, with one its tip does
    FREI = mm(MAG.z + M.HALTER.kragen + M.HALTER.kegel + M.HALTER.bolzen) + 6,
    reise = w => min(OBEN, FREI + (w ? mm(M.LAENGE[w]) : 0));
  function wechsel(alt, neu, von, gehoben) {
    const y = mm(MAG.y),
      xa = alt ? mm(MAG.x[WZ[alt].nr - 1]) : 0,
      xn = mm(MAG.x[WZ[neu].nr - 1]),
      [sx, sy, sz] = MAG.sensor.map(mm),
      L = mm(M.LAENGE[neu]),
      Zv = max(von[2], reise(alt)),
      Zn = reise(neu),
      P = [[...von, EIL, 0]];
    // the motor is switched off; up, the bristles lifted, over the old place, down until the collar lies in its block
    if (alt && WZ[alt].rpm) P.push([...von, EIL, 0, 'halt']);
    P.push([von[0], von[1], Zv, EIL, 0]);
    if (!gehoben) P.push([von[0], von[1], Zv, EIL, 0, 'heb']);
    if (alt) {
      P.push([xa, y, Zv, EIL, 0], [xa, y, GREIF + 10, EIL, 0], [xa, y, GREIF, 600, 0]);
      P.push([xa, y, GREIF, 600, 0, 'los'], [xa, y, FREI, 2400, 0], [xn, y, FREI, EIL, 0]);
    } else P.push([xn, y, Zv, EIL, 0]);
    P.push([xn, y, GREIF + 10, EIL, 0], [xn, y, GREIF, 600, 0], [xn, y, GREIF, 600, 0, 'fest'], [xn, y, Zn, EIL, 0]);
    // its length: over to the sensor, touch, back a little, touch once more slowly
    if (neu !== 'taster') {
      P.push([sx, sy, Zn, EIL, 0], [sx, sy, sz + L + 6, EIL, 0], [sx, sy, sz + L, 300, 0, 'tast']);
      P.push([sx, sy, sz + L + 1.5, 300, 0], [sx, sy, sz + L, 90, 0, 'tast'], [sx, sy, Zn, EIL, 0]);
      P.push([sx, sy, Zn, EIL, 0, 'senk']);
    }
    return P;
  }
  const HEIM = [0, mm(M.WEG.y[0]) + 4, OBEN]; // where the spindle waits while hands are at the board
  // the reference run: z up first, then x to the left, then y all the way back; every switch is touched twice, the second time slowly
  function referenz() {
    const x1 = mm(M.WEG.x[1]),
      y0 = mm(M.WEG.y[0]),
      z1 = mm(M.WEG.z[1]),
      P = [[-70, -140, mm(M.Z0) + 96, EIL, 0]];
    const fahr = (von, nach, zurueck, v) =>
      P.push([...nach, v, 0, 'ref'], [...zurueck, 900, 0], [...nach, 150, 0, 'ref'], [...zurueck, 900, 0]);
    fahr(0, [-70, -140, z1], [-70, -140, z1 - 2], 1500);
    fahr(0, [x1, -140, z1 - 2], [x1 - 2, -140, z1 - 2], 2700);
    fahr(0, [x1 - 2, y0, z1 - 2], [x1 - 2, y0 + 4, z1 - 2], 2700);
    P.push([...HEIM, EIL, 0]);
    return P;
  }
  const komma = v => String(v).replace('.', ',');
  // the same steps where the arm does them: seconds, what stands in the strip
  const ZU = [1.6, 'Spanner schließen', 'Druckluft drückt sie an.'],
    AUF = [1.2, 'Spanner öffnen', 'Die Druckluft lässt nach.'],
    ARM = {
      einlegen: [30, 'Der Arm legt den Rohling ein', 'Er nimmt den obersten vom Stapel.'],
      'spannen-A': ZU,
      'loesen-A': AUF,
      wenden: [34, 'Der Arm wendet das Brett', 'Herausheben, über die lange Seite drehen, zurück in die Ecke.'],
      'spannen-B': ZU,
      'loesen-B': AUF,
      entnehmen: [20, 'Der Arm nimmt das Brett heraus', 'Fertig gefräst. Danach schleifen und ölen.'],
    };
  // o.rand === false: the board was trimmed on the table saw before, the router leaves the sides alone
  function programm(B, o = {}) {
    const R0 = FBRETT.roh(B),
      R = o.rand === false ? Object.assign({}, R0, { l: B.l, b: B.b, rl: 0, rb: 0 }) : R0,
      T = R.dicke,
      PL = platz(B, R),
      taster = o.mass === 'taster',
      winkel = FBRETT.schraeg(B),
      S = [];
    let wz = null,
      wo = [...HEIM],
      oben = false; // the bristles are still lifted from the step before
    const dazu = s => {
      s.i = S.length;
      S.push(s);
      return s;
    };
    const name = w => (w === 'fase' && winkel !== 45 ? 'Winkelfräser' : WZ[w].name);
    const hole = w => {
      if (wz === w) return;
      const P = wechsel(wz, w, wo, oben),
        t = dauer(P);
      dazu({
        art: 'wechsel',
        id: 'wechsel-' + w,
        alt: wz,
        wz: w,
        P,
        T: t,
        t: t[t.length - 1],
        gehoben: oben,
        text: `${name(w)} holen`,
      });
      const e = P[P.length - 1];
      wo = [e[0], e[1], e[2]];
      wz = w;
      oben = w === 'taster';
    };
    const bahn = (id, seite, w, P, text, x = {}) => {
      hole(w);
      const p = PL[seite === 'A' ? 0 : 1],
        L = mm(M.LAENGE[w]),
        // from the magazine to the place, high above the wood: the way there belongs to the path
        a = [wo[1] - mm(p[1]), mm(p[0]) - wo[0], wo[2] - mm(M.Z0) - L],
        Q = [[...a, EIL, 0], [P[0][0], P[0][1], max(P[0][2], a[2]), EIL, 0], ...P],
        t = dauer(Q);
      dazu(
        Object.assign(
          { art: 'bahn', id, seite, platz: seite === 'A' ? 0 : 1, wz: w, P: Q, T: t, t: t[t.length - 1], text },
          // where a new lane, a new round begins, and how many passes over the face there are: for the strip
          P.runden && { runden: P.runden.map(i => i + 2), zuege: P.zuege || 1 },
          x
        )
      );
      const e = Q[Q.length - 1];
      wo = [mm(p[0]) - e[1], mm(p[1]) + e[0], e[2] + mm(M.Z0) + L];
    };
    // the spindle waits at the back over the magazine: the whole table is free for the hands
    const heim = id => {
      const P = [
          [...wo, EIL, 0],
          [wo[0], wo[1], max(wo[2], reise(wz)), EIL, 0],
          [...HEIM, EIL, 0],
        ],
        t = dauer(P);
      dazu({ art: 'heim', id, wz, P, T: t, t: max(AUSLAUF, t[t.length - 1]), text: 'Spindel fährt nach hinten' });
      wo = [...HEIM];
    };
    const hand = (art, id, t, text, tun, x) => {
      if (!o.arm) return dazu(Object.assign({ art, id, t, text, tun, hand: true }, x));
      // where an arm serves the router its clamps work with compressed air too; the measures of a stack are typed in once
      const [t1, text1, tun1] = ARM[id] || [];
      if (t1) dazu(Object.assign({ art, id, t: t1, text: text1, tun: tun1, arm: true }, x));
    };
    // ---- once a day: switch on, find zero
    {
      const P = referenz(),
        t = dauer(P);
      dazu({ art: 'start', id: 'start', P, T: t, t: t[t.length - 1], einmal: true, text: 'Referenzfahrt' });
    }
    // ---- the first side
    hand('mensch', 'einlegen', 16, 'Rohling in die Ecke legen', 'Links und vorn fest an den Anschlag schieben.');
    hand('spannen', 'spannen-A', 12, 'Spanner anziehen', 'Erst rechts, dann hinten. Sie drücken nur von der Seite.', {
      platz: 0,
    });
    if (taster) bahn('tasten', 'A', 'taster', tasten(B), 'Taster misst das Brett', { messen: true });
    else
      hand(
        'eingeben',
        'eingeben',
        14,
        'Maße eintippen',
        `Länge ${komma(R.l)}, Breite ${komma(R.b)}, Dicke ${komma(R.h)} Millimeter. Dann Start.`
      );
    // off with a millimetre or two: roughly first, then half a millimetre fine
    const zug = d => (d > FEIN + 0.2 ? [d - FEIN, d] : [d]);
    bahn(
      'planen-A',
      'A',
      'plan',
      planen(
        B,
        R,
        R.h,
        zug(R.oben).map(d => R.h - d),
        WZ.plan
      ),
      'Oberseite planen'
    );
    // round the outside, down to just over the stop; the rest when it lies the other way up
    // (of a very thick board it leaves more for the second side: its nut stays over the wood)
    const breit = max(R.rl, R.rb),
      tiefst = max(UNTEN, T - 47);
    if (breit)
      bahn(
        'kontur-A',
        'A',
        'kontur',
        aussen(B, besaeumen(T, tiefst, breit, WZ.kontur), WZ.kontur.vf, 'kontur'),
        'Seiten besäumen',
        {
          holz: T,
        }
      );
    if (B.rille) bahn('rille', 'A', 'kehl', rille(B, T, WZ.kehl), 'Saftrille fräsen', { holz: T });
    const kante = (id, seite, z, art, text) => {
      if (art === 'rund')
        return bahn(
          id,
          seite,
          'rund',
          aussen(
            B,
            [
              [4, z - 3.5],
              [4, z - 6],
            ],
            WZ.rund.vf
          ),
          text[0],
          { holz: z }
        );
      const e = (art === 'fase' ? 3 : 1) * tan((winkel * PI) / 180);
      bahn(id, seite, 'fase', aussen(B, schraege(z, e, winkel, WZ.fase), WZ.fase.vf), text[1], { holz: z });
    };
    kante('kante-A', 'A', T, B.kante, [
      'Obere Kante runden',
      B.kante === 'fase' ? 'Obere Kante anfasen' : 'Obere Kante brechen',
    ]);
    heim('heim-A');
    // ---- turned over, in the same corner
    hand('loesen', 'loesen-A', 8, 'Spanner lösen', 'Späne vom Tisch und vom Anschlag saugen.', { platz: 0 });
    hand('mensch', 'wenden', 16, 'Brett wenden', 'Über die lange Seite drehen, wieder fest in die Ecke schieben.');
    hand('spannen', 'spannen-B', 12, 'Spanner anziehen', 'Die Rille liegt jetzt unten. Dann Start.', { platz: 1 });
    bahn(
      'planen-B',
      'B',
      'plan',
      planen(
        B,
        R,
        T,
        zug(R.unter).map(d => T - d),
        WZ.plan
      ),
      'Unterseite auf Maß planen'
    );
    if (breit)
      bahn(
        'kontur-B',
        'B',
        'kontur',
        aussen(B, besaeumen(B.h, max(UNTEN, T - tiefst - 1.2), breit, WZ.kontur), WZ.kontur.vf, 'kontur'),
        'Seiten fertig besäumen',
        { holz: B.h }
      );
    if (B.unten === 'schweizer')
      bahn(
        'schweizer',
        'B',
        'fase',
        aussen(B, schraege(B.h, B.tief, winkel, WZ.fase), WZ.fase.vf),
        'Schweizer Kante fräsen',
        { holz: B.h }
      );
    else kante('kante-B', 'B', B.h, B.unten, ['Untere Kante runden', 'Untere Kante anfasen']);
    heim('heim');
    hand('loesen', 'loesen-B', 8, 'Spanner lösen', 'Erst rechts, dann hinten.', { platz: 1 });
    hand('mensch', 'entnehmen', 10, 'Brett herausnehmen', 'Fertig gefräst. Danach schleifen und ölen.');
    let t = 0,
      rpm = 0;
    for (const s of S) {
      s.t0 = t;
      t += s.t;
      // does the motor still run from the step before, does it have to come up?
      s.vor = rpm;
      s.rpm = s.art === 'bahn' ? WZ[s.wz].rpm : 0;
      rpm = s.rpm;
    }
    const summe = f => S.filter(f).reduce((a, s) => a + s.t, 0),
      mensch = summe(s => s.hand),
      einmal = summe(s => s.einmal);
    return {
      B,
      R,
      platz: PL,
      schritte: S,
      t,
      mensch,
      einmal,
      maschine: t - mensch - einmal,
      mass: taster ? 'taster' : 'tippen',
      arm: !!o.arm,
      rand: breit > 0,
    };
  }
  // ---- where everything is at a second ----
  const glatt = t => {
    t = max(0, min(1, t));
    return t * t * (3 - 2 * t);
  };
  // how far a pause with this mark is through at second u of a step: 0 not yet, 1 done
  function durch(s, u, marke) {
    for (let i = 1; i < s.P.length; i++)
      if (s.P[i][5] === marke) return max(0, min(1, (u - s.T[i - 1]) / (s.T[i] - s.T[i - 1])));
    return -1;
  }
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
    out.luft = out.tast = false;
    out.wz = wzVor(prog, a);
    let holz = 0,
      gehoben = 0;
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
        z = P0[2] + (P1[2] - P0[2]) * w,
        marke = i < k ? P1[5] || '' : '';
      out.luft = marke === 'heb' || marke === 'los' || marke === 'fest' || marke === 'senk';
      // the moment the tip or the ball touches
      out.tast = (marke === 'tast' && w > 0.96) || (P0[5] === 'tast' && w < 0.12);
      if (s.art === 'bahn') {
        const p = prog.platz[s.platz];
        out.x = p[0] - y / 1000;
        out.y = p[1] + x / 1000;
        out.z = z / 1000;
        out.n = M.Z0 + z / 1000 + M.LAENGE[s.wz];
        out.cut = P1[4] && w < 1 ? 1 : 0;
        out.wz = s.wz;
        holz = P1[6] || s.holz || prog.R.h;
        gehoben = s.messen ? 1 : 0;
      } else {
        out.x = x / 1000;
        out.y = y / 1000;
        out.n = z / 1000;
        if (s.art === 'wechsel') {
          // what hangs in the spindle: the old one until it is let go, nothing, the new one once it is gripped
          const los = s.P.findIndex(q => q[5] === 'los'),
            fest = s.P.findIndex(q => q[5] === 'fest');
          out.wz = i >= fest ? s.wz : s.alt && i < los ? s.alt : null;
          gehoben = s.gehoben ? 1 : glatt(durch(s, u, 'heb'));
          const se = durch(s, u, 'senk');
          if (se > 0) gehoben *= 1 - glatt(se);
        } else out.wz = s.wz || null;
        out.z = out.n - M.Z0 - (out.wz ? M.LAENGE[out.wz] : 0);
      }
    } else {
      // it rests where the last path ended
      const q = ruhe(prog, a);
      out.x = q[0];
      out.y = q[1];
      out.n = q[2];
      out.k = 0;
      out.w = out.anteil;
      out.z = out.n - M.Z0 - (out.wz ? M.LAENGE[out.wz] : 0);
    }
    // the motor: it runs out over a while, comes up over a while
    out.rpm =
      s.rpm > s.vor
        ? s.vor + (s.rpm - s.vor) * glatt(u / HOCHLAUF)
        : s.rpm < s.vor
          ? s.rpm + (s.vor - s.rpm) * (1 - min(1, u / AUSLAUF)) ** 1.6
          : s.rpm;
    // the tips of the bristles over the table: they lie on the wood, on the table, or hang; for a change of tools they are lifted
    out.absaug = borsten(prog, s, out, holz / 1000, gehoben);
    return out;
  }
  function borsten(prog, s, o, holz, gehoben) {
    const n = o.n - M.Z0;
    let z = max(0, n + M.ABS.tief);
    if (s.art === 'bahn' && holz > z) {
      // how far the shoe stands over the board, in both directions: it settles over a finger's breadth
      const p = prog.platz[s.platz],
        l = prog.R.l / 2000,
        b = prog.R.b / 2000,
        dx = min(o.x + M.ABS.x[1], p[0] + b) - max(o.x + M.ABS.x[0], p[0] - b),
        dy = min(o.y + M.ABS.y[1], p[1] + l) - max(o.y + M.ABS.y[0], p[1] - l);
      z += (holz - z) * glatt(min(dx, dy) / 0.012);
    }
    return z + (n + M.ABS.hoch - z) * gehoben;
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
      return [p[0] - e[1] / 1000, p[1] + e[0] / 1000, M.Z0 + e[2] / 1000 + M.LAENGE[s.wz]];
    }
    return HEIM.map(v => v / 1000);
  }
  // minutes: what one waits for, what the hands do, what takes how long
  function zeiten(prog) {
    const z = {
      mensch: prog.mensch / 60,
      maschine: prog.maschine / 60,
      einmal: prog.einmal / 60,
      wechsel: 0,
      fraesen: 0,
      wege: 0,
      je: {},
    };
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
  return {
    WZ,
    SLOT,
    EIL,
    KC,
    UNTEN,
    HEIM,
    platz,
    hoch,
    programm,
    stelle,
    zeiten,
    werkzeuge,
    meter,
    leistung,
    dauer,
    reise,
  };
})();
