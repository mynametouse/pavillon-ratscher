// ===================== natur-spass 5: riding the zip line (GGSPASS art 'seilbahn') =====================
// Up the ladder onto the deck, E: sit down, push off. The way, the speed, the give of the rope, the seat swinging below the trolley and the
// spring at the end are worked out in gb_spass_rein.js (seil, fahrt); here the rope, the trolley, the seat and the rider follow it. At the
// end one gets off by oneself, Q or Esc before that. The seat stays where it stopped – at the start E fetches it back on its thin rope.
import { GBSPREIN as R } from '../gbau/gb_spass_rein.js';
import { PLAY, SFX } from '../game/play.js';
import { P } from '../game/walkable.js';
import { KERN } from '../core/kern.js';
import { GGSPASS } from './gg_spass.js';
import { GGSPKLANG } from './gg_spass_klang.js';
export const GGSPSEIL = (() => {
  const SITZ = 0.76, // the eye over the seat
    GRIFF = 0.72; // the handle below the rope
  const LETZTE = { t: 0, vmax: 0, weit: 0 }; // (tests) the last ride
  const seilVon = X =>
    X.z.S || (X.z.S = R.seil({ l: X.sp.l, za: X.sp.za, zb: X.sp.zb, d: X.sp.d, m: X.sp.m, f: X.sp.f }));
  // the thing's own x of a place on the rope
  const lx = (X, x) => X.sp.a[0] + x;
  // rope, trolley and seat with the trolley at x; last 0 … 1: how much of the rider's weight hangs in it (with it the rope runs in two
  // halves), phi: how far the seat swings
  function setze(X, x, last, phi) {
    const S = seilVon(X),
      sp = X.sp,
      z = S.leer(x) + (S.z(x) - S.leer(x)) * last,
      z0 = S.leer(sp.von),
      st = last ? S.steig(x) * last : 0,
      hk = [lx(X, sp.von), 0, z0 - 0.08];
    if (last)
      X.biege('seil', (a, b, c, o) => {
        const u = Math.max(0, Math.min(sp.l, a - sp.a[0]));
        o[0] = a;
        o[1] = b;
        o[2] = c + (S.form(u, x) - S.leer(u)) * last;
      });
    X.dreh('rolle', [lx(X, sp.von), 0, z0], [lx(X, x), 0, z], Math.atan(st), 'y');
    X.dreh('sitz', hk, [lx(X, x), 0, z - 0.08], phi, 'y');
    // the coil of the brake is pushed together by the trolley
    const f = sp.feder,
      druck = Math.max(0, Math.min(0.72, (x + 0.2 - f) / 2.2));
    if (druck > 0 || X.z.feder) {
      X.z.feder = druck > 0;
      X.biege('feder', (a, b, c, o) => {
        const u = (a - sp.a[0] - f) / 2.2;
        const v = f + 2.2 * (druck + u * (1 - druck));
        o[0] = lx(X, v);
        o[1] = b;
        o[2] = c - S.leer(a - sp.a[0]) + S.leer(v) + (S.form(v, x) - S.leer(v)) * last;
      });
    }
    X.z.x = x;
    return z;
  }
  // where the seat hangs now: [x, z] of its disc in the thing's frame, the handle, the hook
  function wo(X, F) {
    const S = seilVon(X),
      hz = S.leer(F.x) + (S.z(F.x) - S.leer(F.x)) * X.z.k * X.z.k * (3 - 2 * X.z.k) - 0.08,
      l = X.sp.haengt - 0.08,
      s = Math.sin(F.phi),
      c = Math.cos(F.phi),
      p = r => [lx(X, F.x) + s * r, hz - c * r];
    return { sitz: p(l), auge: p(l - SITZ), griff: p(GRIFF - 0.08) };
  }
  function losfahren(X) {
    const S = seilVon(X),
      F = R.fahrt(S, { m: X.sp.m, von: X.sp.von, haengt: X.sp.haengt }),
      ton = GGSPKLANG.schleife('surren'),
      oben = X.welt(X.sp.podest[0], X.sp.podest[1]);
    X.z.F = F;
    X.z.k = 0;
    let t = 0,
      brems = false,
      knarr = 1.5;
    const seat = {
      x: 0,
      y: 0,
      eye: 0,
      yaw: X.az,
      pitch: -6,
      kind: 'sit',
      leaveLabel: 'Abspringen',
      keepKeys: true,
      ruhe: false, // (natur-verweilen: no resting through one's own eyes here – one is seen holding on)
      // one gets off where one is: on the deck, else on the grass below the seat
      get back() {
        if (F.x < 1.5) return [oben[0], oben[1], X.hoch(X.sp.podest[2])];
        const q = X.welt(lx(X, F.x) + Math.sin(F.phi), 0);
        return [q[0], q[1], KERN.ground(q[0], q[1])];
      },
      set back(v) {
        /* follows the ride */
      },
      follow: () => {
        const a = wo(X, F).auge,
          q = X.welt(a[0], 0);
        return { x: q[0], y: q[1], z: X.hoch(a[1]) };
      },
      onLeave: () => {
        if (GGSPASS.nutzung && GGSPASS.nutzung.X === X) GGSPASS.schluss();
      },
    };
    const st = seat.follow();
    Object.assign(seat, { x: st.x, y: st.y, eye: st.z });
    const haende = () => {
      const g = wo(X, F).griff,
        a = X.welt(g[0], 0.19),
        b = X.welt(g[0], -0.19);
      // both fists round the bar, the thumbs towards each other
      GGSPASS.arme([a[0], a[1], X.hoch(g[1])], [b[0], b[1], X.hoch(g[1])], {
        l: [b[0] - a[0], b[1] - a[1], 0],
        r: [a[0] - b[0], a[1] - b[1], 0],
        vor: 0.2,
      });
    };
    GGSPASS.nutze({
      X,
      finger: () => [['Abspringen', 'q']],
      ende: () => {
        if (ton) ton.aus();
        LETZTE.t = F.t;
        LETZTE.vmax = F.vmax;
        LETZTE.weit = F.weit;
        if (PLAY.seat === seat) PLAY.stand(true);
        // the seat swings out by itself, the rope comes up again
        ausschwingen(X, F);
      },
    });
    PLAY.sit(seat);
    GGSPKLANG.spiele('knarr', st.x, st.y);
    GGSPASS.hinweis(
      'Festhalten, Beine hoch – die Feder am Ende bremst · <b>Q</b> springt ab',
      'Festhalten, Beine hoch, die Feder am Ende bremst'
    );
    X.laeuft(dt => {
      t += dt;
      // sitting down takes a moment, then a push with both feet
      const stoss = t > 0.75 && t < 1.45 ? 1.9 : 0;
      if (t > 0.75 && !X.z.ab) {
        X.z.ab = true;
        const q = X.welt(lx(X, F.x), 0);
        GGSPKLANG.spiele('abstoss', q[0], q[1]);
      }
      X.z.k = Math.min(1, t / 0.55);
      if (t > 0.6) R.fahre(F, Math.min(dt, 0.1), stoss);
      setze(X, F.x, X.z.k * X.z.k * (3 - 2 * X.z.k), F.phi);
      haende();
      const q = X.welt(lx(X, F.x), 0),
        v = Math.abs(F.v);
      if (ton) ton.setze(Math.min(1, v / 4) * 0.9, 0.55 + v * 0.17, q[0], q[1]);
      if (F.bremst && !brems && v > 0.8) GGSPKLANG.spiele('feder', q[0], q[1], { vol: Math.min(1, v / 4) });
      brems = F.bremst;
      knarr -= dt * (0.3 + v);
      if (knarr < 0) {
        knarr = 5 + Math.random() * 6;
        GGSPKLANG.spiele('knarr', q[0], q[1], { vol: 0.5 });
      }
      // at rest: the ride is over
      if (F.ruhe > 1.1 && t > 4) GGSPASS.schluss();
    });
  }
  function ausschwingen(X, F) {
    X.z.ab = false;
    let t = 0;
    const S = seilVon(X),
      z0 = S.z(F.x),
      z1 = S.leer(F.x);
    X.laeuft(dt => {
      t += dt;
      const h = Math.min(dt, 0.05),
        l = X.sp.haengt * 0.9;
      F.w += (-(R.G / l) * Math.sin(F.phi) - 0.9 * F.w) * h;
      F.phi += F.w * h;
      // the rope springs back up without its load and settles
      const k = 1 - Math.exp(-t * 5) * Math.cos(t * 17),
        x = F.x;
      X.biege('seil', (a, b, c, o) => {
        const u = Math.max(0, Math.min(X.sp.l, a - X.sp.a[0]));
        o[0] = a;
        o[1] = b;
        o[2] = c + (S.form(u, x) - S.leer(u)) * (1 - k);
      });
      const z = z0 + (z1 - z0) * k,
        v = X.sp.von,
        a = S.leer(v);
      X.dreh('rolle', [lx(X, v), 0, a], [lx(X, x), 0, z], 0, 'y');
      X.dreh('sitz', [lx(X, v), 0, a - 0.08], [lx(X, x), 0, z - 0.08], F.phi, 'y');
      if (t > 3.2 && Math.abs(F.phi) < 0.02 && Math.abs(F.w) < 0.05) {
        X.gerade('seil');
        X.dreh('sitz', [lx(X, v), 0, a - 0.08], [lx(X, x), 0, z1 - 0.08], 0, 'y');
        X.dreh('rolle', [lx(X, v), 0, a], [lx(X, x), 0, z1], 0, 'y');
        X.z.x = x;
        X.laeuft(null);
      }
    });
    X.z.x = F.x;
  }
  // the seat comes back on its thin rope, hand over hand
  function holen(X) {
    let zug = 0;
    const von = X.sp.von;
    X.laeuft(dt => {
      const d = X.z.x - von,
        // pulled in tugs
        v = Math.min(5.5, 1.2 + d * 0.9) * (0.75 + 0.45 * Math.sin((zug += dt * 7)));
      X.z.x = Math.max(von, X.z.x - v * dt);
      setze(X, X.z.x, 0, -0.05 * Math.sin(zug) - 0.04);
      if (Math.floor(zug / 6.283) !== Math.floor((zug - dt * 7) / 6.283)) {
        const q = X.welt(lx(X, X.z.x), 0);
        GGSPKLANG.spiele('ratsche', q[0], q[1], { vol: 0.35, rate: 0.7 });
      }
      if (X.z.x <= von + 1e-6) {
        for (const n of ['rolle', 'sitz']) X.zurueck(n);
        X.gerade('feder');
        X.laeuft(null);
        if (SFX.pick) SFX.pick();
      }
    });
  }
  GGSPASS.art('seilbahn', {
    melde(X) {
      X.z.x = X.sp.von;
      const oben = () => P.feet > X.hoch(X.sp.podest[2]) - 0.45,
        da = () => Math.abs(X.z.x - X.sp.von) < 0.05;
      return [
        {
          r: 1.5,
          prio: 0.1,
          pos: () => {
            const q = X.welt(X.sp.podest[0] + 0.1, 0);
            return [q[0], q[1], X.hoch(X.sp.podest[2]) + 1];
          },
          label: () => (GGSPASS.LAUF.has(X) || !oben() ? null : da() ? 'Aufsitzen und losfahren' : 'Sitz heranholen'),
          run: () => (da() ? losfahren(X) : holen(X)),
        },
      ];
    },
  });
  return { LETZTE, setze, seilVon };
})();
window.GGSPSEIL = GGSPSEIL;
