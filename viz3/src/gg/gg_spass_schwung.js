// ===================== natur-spass 7: the giant swing (GGSPASS art 'riesenschaukel') =====================
// Behind or before the board E: sit down, push off. It swings as a pendulum of its ropes' length (gb_spass_rein.js schwinge): W while it goes
// forward and S while it goes back take it higher – legs out, back into it –, the wrong key at the wrong time brakes. Q or Esc: one gets
// off; from a good swing one flies on over the meadow (the jump every child knows) and hears how far it was. Then the board swings itself out.
import { GBSPREIN as R } from '../gbau/gb_spass_rein.js';
import { PLAY } from '../game/play.js';
import { collide, floorAt, P } from '../game/walkable.js';
import { keys } from '../game/input.js';
import { KERN } from '../core/kern.js';
import { GGSPASS } from './gg_spass.js';
import { GGSPKLANG } from './gg_spass_klang.js';
export const GGSPSCHWUNG = (() => {
  const SITZ = 0.76, // the eye over the seat
    GRIFF = 0.68, // the hands over the seat
    LETZTE = { hoch: 0, sprung: 0, t: 0 }; // (tests) the last time
  // a place on the ropes, r metres up from the board, with the swing at phi: [y, z] of the thing
  const an = (X, phi, r) => {
    const l = X.sp.l - r;
    return [l * Math.sin(phi), X.sp.u - l * Math.cos(phi)];
  };
  function setze(X, phi) {
    const o = [0, 0, X.sp.u];
    X.dreh('sitz', o, o, phi, 'x');
    X.z.phi = phi;
  }
  function schaukeln(X) {
    const S = R.schaukel({ l: X.sp.l - 0.1, phi: X.z.phi || 0, w: X.z.S ? X.z.S.w : 0 }),
      wind = GGSPKLANG.schleife('sausen'),
      kurs = X.az - 90; // the way its own y points
    X.z.S = S;
    let t = 0,
      vor = 0, // last side of the swing: where the ropes creak
      w0 = 0,
      knie = 0,
      ruecken = 0,
      tipp = 0;
    const seat = {
      yaw: kurs,
      pitch: -2,
      kind: 'sit',
      leaveLabel: () => (Math.abs(S.w * S.l) > 1.6 ? 'Abspringen' : 'Aufstehen'),
      keepKeys: true,
      ruhe: false, // (natur-verweilen: no resting through one's own eyes here – one is seen holding on, the keys give the swing)
      get back() {
        const q = X.welt(0, an(X, S.phi, 0)[0] + 0.35);
        return [q[0], q[1], KERN.ground(q[0], q[1])];
      },
      set back(v) {
        /* follows the swing */
      },
      follow: () => {
        const a = an(X, S.phi, SITZ),
          q = X.welt(0, a[0]);
        return { x: q[0], y: q[1], z: X.hoch(a[1]) };
      },
      onLeave: () => {
        if (GGSPASS.nutzung && GGSPASS.nutzung.X === X) GGSPASS.schluss();
      },
    };
    const st = seat.follow();
    Object.assign(seat, { x: st.x, y: st.y, eye: st.z });
    const haltung = () => {
      const g = an(X, S.phi, GRIFF),
        s = an(X, S.phi, 0.09),
        a = X.welt(-X.sp.sb, g[0]),
        b = X.welt(X.sp.sb, g[0]),
        p = X.welt(0, s[0]);
      // both fists round the ropes, thumbs up
      const o = an(X, S.phi, GRIFF + 0.2),
        c = X.welt(-X.sp.sb, o[0]),
        seil = [c[0] - a[0], c[1] - a[1], o[1] - g[1]];
      GGSPASS.arme([a[0], a[1], X.hoch(g[1])], [b[0], b[1], X.hoch(g[1])], {
        l: seil,
        r: seil,
        vor: 0.8,
        ell: [0.42, 1, 0.45],
      });
      GGSPASS.neige({ p: [p[0], p[1], X.hoch(s[1])], phi: S.phi, knie, ruecken });
    };
    GGSPASS.nutze({
      X,
      finger: () => [
        ['Vor', 'w', 1],
        ['Zurück', 's', 1],
        ['Abspringen', 'q'],
      ],
      ende: () => {
        if (wind) wind.aus();
        LETZTE.t = t;
        const v = S.w * S.l;
        if (PLAY.seat === seat) PLAY.stand(true);
        // off in full swing: one flies on
        if (Math.abs(v) > 1.6 && t > 1.5) springe(X, S, v);
        ausschwingen(X, S);
      },
    });
    PLAY.sit(seat);
    GGSPKLANG.spiele('knarr', st.x, st.y);
    GGSPASS.hinweis(
      'Schwung holen: <b>W</b>, wenn es vorwärts geht, <b>S</b> beim Zurück · <b>Q</b> springt ab',
      'Schwung holen: „Vor“ halten, wenn es vorwärts geht, dann „Zurück“'
    );
    X.laeuft(dt => {
      t += dt;
      const h = Math.min(dt, 0.1),
        w = keys.has('w') || keys.has('arrowup'),
        s = keys.has('s') || keys.has('arrowdown'),
        druck = (w ? 1 : 0) - (s ? 1 : 0),
        // the first push with the feet
        an0 = t > 0.6 && t < 1.25 ? 1.5 : 0,
        phi0 = S.phi;
      if (an0 && !X.z.ab) {
        X.z.ab = true;
        GGSPKLANG.spiele('abstoss', st.x, st.y);
      }
      if (t > 0.6) R.schwinge(S, h, druck || an0);
      setze(X, S.phi);
      LETZTE.hoch = Math.max(LETZTE.hoch, S.hoch);
      // the body works along: legs out and leaning back going forward, legs under the board and bent forward going back
      const mit = 1 - Math.exp(-h * 7),
        zielK = druck > 0 ? 0.95 : druck < 0 ? -0.55 : 0.3 * Math.sign(S.w) * Math.min(1, Math.abs(S.w));
      knie += (zielK - knie) * mit;
      ruecken += ((druck > 0 ? 0.24 : druck < 0 ? -0.2 : 0) - ruecken) * mit;
      haltung();
      // the view goes up with it a little; where one looks stays one's own
      P.pitch = R.klemm(P.pitch + (S.phi - phi0) * 57.3 * 0.42, -70, 70);
      const v = Math.abs(S.w * S.l),
        q = X.welt(0, X.sp.l * Math.sin(S.phi));
      if (wind) wind.setze(Math.min(1, (v * v) / 22), 0.7 + v * 0.07, q[0], q[1]);
      // where it turns the ropes work in their thimbles
      if (w0 * S.w < 0 && Math.abs(S.phi) > 0.12) {
        vor++;
        GGSPKLANG.spiele('knarr', q[0], q[1], {
          vol: Math.min(1, 0.25 + Math.abs(S.phi)),
          rate: vor % 2 ? 1.05 : 0.86,
        });
        if (S.hoch > 1 && !tipp) {
          tipp = 1;
          GGSPASS.denke('Von hier oben sieht man über die Hecke.', 3200);
        }
      }
      w0 = S.w;
    });
  }
  // the walker flies: straight on with the speed of the board, down with gravity, until there is ground again
  function springe(X, S, v) {
    const k = ((X.az - 90) * Math.PI) / 180,
      s = an(X, S.phi, 0),
      p = X.welt(0, s[0]),
      vh = v * Math.cos(S.phi),
      dx = Math.sin(k),
      dy = Math.cos(k);
    P.x = p[0];
    P.y = p[1];
    P.feet = Math.max(X.hoch(s[1]) - 0.35, floorAt(P.x, P.y, 0.5) + 0.02);
    P.vz = Math.max(0.4, v * Math.sin(S.phi) + 0.6);
    P.air = true;
    P.airT = 0.2;
    P.cam = null;
    const x0 = P.x,
      y0 = P.y;
    let t = 0;
    const ab = KERN.tick(dt => {
      t += dt;
      const h = Math.min(dt, 0.1);
      if (P.air && t < 4) {
        const n = [P.x + dx * vh * h, P.y + dy * vh * h];
        collide(n, P.feet, true);
        P.x = n[0];
        P.y = n[1];
        return;
      }
      ab();
      const w = Math.hypot(P.x - x0, P.y - y0);
      LETZTE.sprung = w;
      GGSPKLANG.spiele('plumps', P.x, P.y, { vol: 0.8, rate: 0.7 });
      if (w > 0.8)
        GGSPASS.denke(
          w > 3
            ? `${w.toFixed(1).replace('.', ',')} m weit gesprungen. Das merkt man morgen in den Knien.`
            : `${w.toFixed(1).replace('.', ',')} m weit gesprungen.`,
          3600
        );
    }, 'gg/gg_spass:sprung');
  }
  function ausschwingen(X, S) {
    X.z.ab = false;
    S.seil = 0.22; // the empty board is light: the air stops it soon
    X.laeuft(dt => {
      R.schwinge(S, Math.min(dt, 0.1), 0);
      setze(X, S.phi);
      if (S.hoch < 0.012) {
        S.phi = S.w = 0;
        X.z.phi = 0;
        X.zurueck('sitz');
        X.laeuft(null);
      }
    });
  }
  GGSPASS.art('riesenschaukel', {
    melde(X) {
      X.z.phi = 0;
      return [
        {
          r: 1.7,
          prio: 0.1,
          pos: () => {
            const q = X.welt(0, X.sp.l * Math.sin(X.z.phi || 0));
            return [q[0], q[1], X.hoch(X.sp.sitz)];
          },
          // (still swinging: one waits until it goes slowly)
          label: () => (X.z.S && GGSPASS.LAUF.has(X) && X.z.S.hoch > 0.25 ? null : 'Schaukeln'),
          run: () => schaukeln(X),
        },
      ];
    },
  });
  return { LETZTE };
})();
window.GGSPSCHWUNG = GGSPSCHWUNG;
