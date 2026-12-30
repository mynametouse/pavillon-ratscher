// ===================== natur-spass 8: the boule court (GGSPASS art 'boulebahn') =====================
// In the circle E: first the little red one, then six balls, light and dark in turn (two can play at one keyboard, or one against oneself).
// One looks where it shall go, holds E – the arm swings back, the longer the farther – and lets go. Q: rolled, half high, high. The balls fly,
// land, roll and knock each other about as gb_spass_rein.js works it out; which colour lies nearer is said in a thought, nobody counts. They lie
// where they stopped until one picks them up.
import { GBSPREIN as R } from '../gbau/gb_spass_rein.js';
import { PLAY, SFX } from '../game/play.js';
import { P } from '../game/walkable.js';
import { KERN } from '../core/kern.js';
import { GGSPASS } from './gg_spass.js';
import { GGSPKLANG } from './gg_spass_klang.js';
export const GGSPKUGEL = (() => {
  const GRAD = Math.PI / 180,
    HAND = 0.82, // the hand when it lets go
    VOLL = 1.35, // s to swing the arm right back
    ARTEN = [
      { name: 'halb hoch', w: 38 * GRAD, v0: 2.6, v1: 9.4 },
      { name: 'hoch', w: 58 * GRAD, v0: 3, v1: 11 },
      { name: 'gerollt', w: 9 * GRAD, v0: 1.8, v1: 7.6 },
    ],
    S = { wuerfe: 0, letzter: null, stand: null };
  const name = i => (i ? 'kugel' + (i - 1) : 'sau'),
    de = (w, n = 0) => w.toFixed(n).replace('.', ',');
  // where every ball lies in its rack: [x, y, z] as built (gb_spass.js boulebahn)
  const heim = (X, i) => {
    const [x, y, z] = X.sp.brett;
    return i ? [x, y - 0.29 + (i - 1) * 0.115, z] : [x, y + 0.345, z - 0.015];
  };
  const feld = X => ({ hx: X.sp.hx, hy: X.sp.hy, bande: X.sp.bande, hoch: 0.36 });
  const neu = X => {
    X.z.Q = [];
    for (let i = 0; i < 7; i++) {
      const h = heim(X, i);
      X.z.Q.push(
        R.boule({ x: h[0], y: h[1], z: h[2] - X.sp.z, r: i ? 0.037 : 0.016, m: i ? 0.7 : 0.018, da: false, ruht: true })
      );
    }
    X.z.nr = 0;
  };
  const setze = (X, i) => {
    const k = X.z.Q[i];
    X.dreh(name(i), heim(X, i), [k.x, k.y, k.z + X.sp.z], 0);
  };
  // what one hears where: steel, gravel, timber
  const ton = X => (art, k, v) => {
    const q = X.welt(k.x, k.y);
    if (art === 'klack')
      GGSPKLANG.spiele('klack', q[0], q[1], { vol: Math.min(1, 0.25 + v * 0.3), rate: k.m < 0.1 ? 1.5 : 1 });
    else if (art === 'plumps')
      GGSPKLANG.spiele('plumps', q[0], q[1], {
        vol: Math.min(1, 0.2 + v * 0.16) * (k.m < 0.1 ? 0.4 : 1),
        rate: k.m < 0.1 ? 1.8 : 1.1,
      });
    else GGSPKLANG.spiele('holz', q[0], q[1], { vol: Math.min(1, 0.3 + v * 0.25) });
  };
  // the balls move until the last one lies still
  function laufen(X) {
    const F = feld(X),
      T = ton(X),
      roll = GGSPKLANG.schleife('rollen');
    X.laeuft(dt => {
      const lebt = R.rolle(X.z.Q, Math.min(dt, 0.1), F, T);
      let v = 0,
        w = null;
      X.z.Q.forEach((k, i) => {
        if (!k.da) return;
        setze(X, i);
        const u = Math.hypot(k.vx, k.vy);
        if (u > v && k.z < k.r + 0.004) {
          v = u;
          w = k;
        }
      });
      if (roll) {
        const q = w ? X.welt(w.x, w.y) : [P.x, P.y];
        roll.setze(w ? Math.min(1, v / 3) * 0.8 : 0, 0.75 + v * 0.12, q[0], q[1]);
      }
      if (lebt) return;
      if (roll) roll.aus();
      X.laeuft(null);
      liegt(X);
    });
  }
  // everything lies: what one would say to each other
  function liegt(X) {
    const Q = X.z.Q;
    for (const k of Q) k.liegt = k.da;
    const n = X.z.nr - 1,
      k = Q[n],
      d = Math.hypot(k.x - Q[0].x, k.y - Q[0].y) - k.r - Q[0].r,
      drin = Math.abs(k.x) < X.sp.hx && Math.abs(k.y) < X.sp.hy;
    S.letzter = { nr: n, x: k.x, y: k.y, d, drin };
    if (!n) {
      if (!drin) {
        GGSPASS.denke('Das Schweinchen liegt im Gras. Noch einmal.', 3000);
        k.da = k.liegt = false;
        X.z.nr = 0;
        const h = heim(X, 0);
        Object.assign(k, { x: h[0], y: h[1], z: h[2] - X.sp.z });
        setze(X, 0);
      } else GGSPASS.denke(`${de(k.y - X.sp.kreis[1], 1)} m. Jetzt die helle Kugel.`, 2600);
      return zeige(X);
    }
    const st = R.stand(Q);
    S.stand = st;
    const cm = Math.round(d * 100);
    let t = !drin
      ? 'Ins Gras. Die zählt nicht mehr mit – es zählt ja auch keiner.'
      : cm <= 3
        ? 'Press dran! Näher geht es nicht.'
        : cm < 25
          ? `${cm} cm. Sehr schön gelegt.`
          : cm < 90
            ? `${cm} cm vom Schweinchen.`
            : `${de(d, 1)} m daneben. Der Splitt war schuld.`;
    if (X.z.nr >= 7 && st)
      t = `${st.vorn ? 'Die dunklen' : 'Die hellen'} liegen vorn, ${st.punkte === 1 ? 'eine Kugel' : ['', '', 'zwei Kugeln', 'drei Kugeln'][st.punkte]} besser. Die beste ${Math.round(st.nah * 100)} cm.`;
    GGSPASS.denke(t, X.z.nr >= 7 ? 5200 : 2800);
    zeige(X);
  }
  function zeige(X) {
    if (!GGSPASS.nutzung || GGSPASS.nutzung.X !== X) return;
    const n = X.z.nr,
      A = ARTEN[X.z.art || 0];
    if (n >= 7)
      return void GGSPASS.hinweis('Alle geworfen · <b>E</b> sammelt sie ein · <b>Esc</b> hört auf', 'Alle geworfen');
    const kraft = X.z.zieht ? Math.round(X.z.kraft * 10) : 0;
    GGSPASS.hinweis(
      X.z.zieht
        ? `Loslassen wirft · ${'▮'.repeat(kraft)}${'▯'.repeat(10 - kraft)}`
        : `${n ? (n % 2 ? 'Helle' : 'Dunkle') + ' Kugel' : 'Schweinchen'} · <b>E</b> halten und loslassen · <b>Q</b> ${A.name}`,
      X.z.zieht
        ? `Loslassen wirft · ${'▮'.repeat(kraft)}${'▯'.repeat(10 - kraft)}`
        : `${n ? (n % 2 ? 'Helle' : 'Dunkle') + ' Kugel' : 'Schweinchen'} · halten holt aus, loslassen wirft`
    );
  }
  function spielen(X) {
    const [kx, ky] = X.sp.kreis,
      hin = X.welt(kx, ky),
      kurs = X.az - 90;
    if (!X.z.Q || X.z.nr >= 7) neu(X);
    X.z.art = X.z.art || 0;
    X.z.zieht = false;
    P.yaw = kurs;
    P.pitch = -9;
    const halte = dt => {
      // one stands in the circle; who walks away has stopped playing
      const dx = P.x - hin[0],
        dy = P.y - hin[1],
        d = Math.hypot(dx, dy);
      if (d > 0.62) return void GGSPASS.schluss();
      const wurf = X.z.zieht || X.z.wirft > 0;
      if (wurf || d < 0.22) {
        P.x -= dx * Math.min(1, dt * 7);
        P.y -= dy * Math.min(1, dt * 7);
      }
      if (X.z.wirft > 0) X.z.wirft -= dt;
      if (X.z.zieht) {
        const alt = Math.round(X.z.kraft * 10);
        X.z.zeit += dt;
        // right back after VOLL seconds, then the arm comes forward again
        const u = (X.z.zeit / VOLL) % 2;
        X.z.kraft = u < 1 ? u : 2 - u;
        if (Math.round(X.z.kraft * 10) !== alt) zeige(X);
      }
      haende(X);
    };
    GGSPASS.nutze({
      X,
      tick: halte,
      finger: () =>
        X.z.nr >= 7
          ? [
              ['Einsammeln', 'e'],
              ['Aufhören', 'Escape'],
            ]
          : [
              ['Werfen', 'e', 1],
              [ARTEN[X.z.art || 0].name, 'q'],
              ['Aufhören', 'Escape'],
            ],
      taste: (k, an, e) => {
        if (k === 'q') {
          if (an && !e.repeat && !X.z.zieht) {
            X.z.art = ((X.z.art || 0) + 1) % ARTEN.length;
            zeige(X);
          }
          return true;
        }
        if (k !== 'e' && k !== 'enter') return false;
        if (an && e.repeat) return true;
        if (an) {
          if (GGSPASS.LAUF.has(X)) return true;
          if (X.z.nr >= 7) sammle(X, () => zeige(X));
          else {
            X.z.zieht = true;
            X.z.zeit = 0;
            X.z.kraft = 0;
            if (SFX.pick) SFX.pick();
            zeige(X);
          }
        } else if (X.z.zieht) wirf(X);
        return true;
      },
      ende: () => {
        // a ball still in the hand goes back into the rack
        if (X.z.zieht) {
          X.z.zieht = false;
          const h = heim(X, X.z.nr);
          X.dreh(name(X.z.nr), h, h, 0);
        }
      },
    });
    zeige(X);
  }
  // the right hand: swings back while one holds, forward when one lets go; the ball lies in it
  function haende(X) {
    if (!X.z.zieht && !(X.z.wirft > 0)) return void GGSPASS.arme(null);
    const y = P.yaw * GRAD,
      f = [Math.sin(y), Math.cos(y)],
      r = [f[1], -f[0]],
      // −: behind the back
      u = X.z.zieht ? -0.15 - 0.75 * X.z.kraft : 0.95 - X.z.wirft * 1.4,
      vor = Math.sin(u) * 0.62,
      z = P.feet + 1.34 - Math.cos(u) * 0.62,
      p = [P.x + f[0] * vor + r[0] * 0.25, P.y + f[1] * vor + r[1] * 0.25, z];
    const lege = c => {
      const q = lokal(X, c[0], c[1]);
      X.dreh(name(X.z.nr), heim(X, X.z.nr), [q[0], q[1], c[2] - X.hoch(0)], 0);
    };
    GGSPASS.arme(null, p, X.z.zieht ? { zu: 0.42, ball: { r: X.z.Q[X.z.nr].r || 0.037, setze: lege } } : { zu: 0.15 });
    if (!X.z.zieht) return;
    // (with one's own eyes there is no figure to hold it: about where the hand would be)
    lege([p[0] + f[0] * 0.05, p[1] + f[1] * 0.05, p[2] - 0.1]);
    X.z.Q[X.z.nr].hand = true;
  }
  const lokal = (X, x, y) => {
    const r = X.L.r,
      dx = x - r.cx,
      dy = y - r.cy;
    return [dx * r.c + dy * r.s, -dx * r.s + dy * r.c];
  };
  function wirf(X) {
    X.z.zieht = false;
    X.z.wirft = 0.42;
    const A = ARTEN[X.z.art],
      i = X.z.nr,
      k = X.z.Q[i],
      a = lokal(X, P.x, P.y),
      // how far one looks to the side of the court's own direction; nobody throws backwards
      seite = R.klemm((((P.yaw - (X.az - 90) + 540) % 360) - 180) * GRAD, -0.9, 0.9),
      // a light ball needs less, it is thrown with the fingers
      v = (A.v0 + (A.v1 - A.v0) * X.z.kraft) * (i ? 1 : 0.94);
    Object.assign(k, {
      x: a[0] + Math.sin(seite) * 0.45 + 0.16,
      y: a[1] + Math.cos(seite) * 0.45,
      z: (A.w < 0.3 ? 0.32 : HAND) - X.sp.z,
    });
    R.werfe(k, v, A.w, seite);
    k.liegt = false;
    X.z.nr++;
    S.wuerfe++;
    GGSPKLANG.spiele('wurf', P.x, P.y, { vol: 0.22, rate: 1.7 });
    zeige(X);
    laufen(X);
  }
  // picked up one after the other: they go back into their rack in little arcs
  function sammle(X, fertig) {
    const Q = X.z.Q,
      von = Q.map(k => [k.x, k.y, k.z + X.sp.z]);
    let t = 0,
      n = -1;
    X.laeuft(dt => {
      t += dt;
      for (let i = 0; i < 7; i++) {
        const u = R.klemm((t - i * 0.16) / 0.5, 0, 1),
          h = heim(X, i),
          e = u * u * (3 - 2 * u);
        X.dreh(
          name(i),
          h,
          [
            von[i][0] + (h[0] - von[i][0]) * e,
            von[i][1] + (h[1] - von[i][1]) * e,
            von[i][2] + (h[2] - von[i][2]) * e + Math.sin(Math.PI * u) * 0.7,
          ],
          0
        );
        if (u >= 1 && i > n) {
          n = i;
          const q = X.welt(h[0], h[1]);
          GGSPKLANG.spiele(i ? 'klack' : 'holz', q[0], q[1], { vol: 0.4, rate: 0.9 + i * 0.03 });
        }
      }
      if (t < 0.16 * 6 + 0.55) return;
      for (let i = 0; i < 7; i++) X.zurueck(name(i));
      neu(X);
      X.laeuft(null);
      if (fertig) fertig();
    });
  }
  // sitting on the bench beside the court
  function setzen(X, i) {
    const b = X.sp.bank[i],
      q = X.welt(b[0], b[1]),
      v = X.welt(b[0] + 0.6, b[1]);
    PLAY.sit({
      x: q[0],
      y: q[1],
      eye: X.hoch(b[2]) + 0.76,
      yaw: X.az + 180, // over the court
      pitch: -8,
      kind: 'sit',
      leaveLabel: 'Aufstehen',
      back: [v[0], v[1], KERN.ground(v[0], v[1])],
    });
  }
  GGSPASS.art('boulebahn', {
    melde(X) {
      neu(X);
      const frei = () => !GGSPASS.LAUF.has(X);
      return [
        {
          r: 0.95,
          prio: 0.1,
          pos: () => {
            const q = X.welt(X.sp.kreis[0], X.sp.kreis[1]);
            return [q[0], q[1], X.hoch(0.6)];
          },
          label: () => (!frei() ? null : X.z.nr > 0 && X.z.nr < 7 ? 'Weiterspielen' : 'Boule spielen'),
          run: () => spielen(X),
        },
        {
          r: 1.1,
          pos: () => {
            const q = X.welt(X.sp.brett[0], X.sp.brett[1]);
            return [q[0], q[1], X.hoch(0.5)];
          },
          label: () => (frei() && X.z.nr > 0 ? 'Kugeln einsammeln' : null),
          run: () => sammle(X),
        },
        ...X.sp.bank.map((b, i) => ({
          r: 1.1,
          pos: () => {
            const q = X.welt(b[0], b[1]);
            return [q[0], q[1], X.hoch(0.6)];
          },
          label: () => 'Hinsetzen',
          run: () => setzen(X, i),
        })),
      ];
    },
  });
  return { S, ARTEN };
})();
window.GGSPKUGEL = GGSPKUGEL;
