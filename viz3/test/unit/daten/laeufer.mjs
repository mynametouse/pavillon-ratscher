// Somebody who plays gg/gg_mitbau.js: walks to where the marker is, presses E, holds it until the bar is full – with the button's rules of
// game/play.js (reach, moving away breaks it off). For the unit test and the workbench; E: the stand-in modules (spiel_ersatz.mjs).
export function laeufer(GGMIT, B, E, R, o = {}) {
  const A = GGMIT.AKT,
    P = E.P,
    tempo = o.tempo || 2.5;
  const L = {
    hold: null,
    weg: null,
    ziel: '',
    t: 0,
    wartet: 0,
    drin: 0,
    geister: 0,
    abbruch: 0,
    fehler: null,
    notiz: [],
  };
  globalThis.window.PLAY = {
    get hold() {
      return L.hold;
    },
  };
  // inside a wall of the game's list?
  const drin = (x, y) =>
    E.COL.some(c => {
      if (c[5] < c[4] || !c[9]) return false;
      const r = c[9],
        dx = x - r.cx,
        dy = y - r.cy,
        u = dx * r.c + dy * r.s,
        v = -dx * r.s + dy * r.c;
      return u > c[0] - 0.12 && u < c[1] + 0.12 && v > c[2] - 0.12 && v < c[3] + 0.12;
    });
  L.takt = dt => {
    const M = GGMIT.M;
    if (!M || B.fertig || L.fehler) return false;
    L.t += dt;
    GGMIT.takt(dt);
    P.speed = 0;
    if (L.hold) {
      const h = L.hold;
      h.t += dt;
      if (Math.hypot(P.x - h.x, P.y - h.y) > A.rMove) {
        A.cancel();
        L.hold = null;
        L.abbruch++;
        return true;
      }
      A.work(Math.min(1, h.t / h.dur), dt);
      if (h.t >= h.dur) {
        L.hold = null;
        A.run();
      }
      return true;
    }
    const p = M.tat && A.pos();
    if (!p) {
      if ((L.wartet += dt) > 60) L.fehler = `nothing to do for a minute in step ${M.i + 1}`;
      return true;
    }
    const d = Math.hypot(p[0] - P.x, p[1] - P.y),
      label = A.label();
    // near enough – or as near as the way goes
    if (d < A.r() * 0.55 || (L.weg && L.weg.s > L.weg.w.L && d < A.r())) {
      if (!label || !M.tat.geht) {
        if ((L.wartet += dt) > 60) L.fehler = `waits for a minute in step ${M.i + 1}: ${M.tat.label}`;
        return true;
      }
      L.wartet = 0;
      L.weg = null;
      const n = A.hold();
      if (n) {
        L.hold = { t: 0, dur: n, x: P.x, y: P.y };
        A.start();
      } else A.run();
      return true;
    }
    const a = B.vonOrt(P.x, P.y),
      z = B.vonOrt(p[0], p[1]),
      k = z.map(v => v.toFixed(2)).join();
    if (!L.weg || L.ziel !== k) {
      const w = R.pfad(M.F, a, z, []);
      if (w.geist) {
        L.geister++;
        L.notiz.push(`no way in step ${M.i + 1} to ${k}: ${M.tat.label}`);
      }
      L.weg = { w: R.wegAus(w.p), s: 0 };
      L.ziel = k;
    }
    L.weg.s += tempo * dt;
    const q0 = R.aufWeg(L.weg.w, L.weg.s, [0, 0]),
      q = B.zuOrt(q0[0], q0[1]);
    if (Math.hypot(q[0] - P.x, q[1] - P.y) > 1e-3)
      P.body = P.yaw = (Math.atan2(q[0] - P.x, q[1] - P.y) * 180) / Math.PI;
    P.x = q[0];
    P.y = q[1];
    P.feet = B.gz + R.hoeheWeich(M.F, q0[0], q0[1]);
    P.speed = tempo;
    if (drin(P.x, P.y)) {
      L.drin++;
      if (L.drin % 20 === 1)
        L.notiz.push(`in a wall in step ${M.i + 1} at ${q0.map(v => v.toFixed(1))}: ${M.tat.label}`);
    }
    if (L.weg.s > L.weg.w.L + 1) {
      if ((L.wartet += dt) > 20) L.fehler = `does not get there in step ${M.i + 1}: ${M.tat.label}, ${d.toFixed(2)} m`;
    } else L.wartet = 0;
    return true;
  };
  return L;
}
