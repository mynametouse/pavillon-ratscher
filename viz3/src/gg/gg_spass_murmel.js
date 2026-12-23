// ===================== natur-spass 12: letting the balls run (GGSPASS art 'murmelbahn') =====================
// At the upper end E pulls the cord: the rocker lets one ball go. Where it is at every moment, when it knocks and which bar it wakes is worked
// out once for all of them (gb_spass_murmel.js lauf) – here the balls only follow that way, each with its own time. The next one may follow three
// seconds later: the same tune again over the first, a canon. Six balls, then somebody carries the pail back up. Nothing runs when none rolls.
import { GBSPMURMEL as M } from '../gbau/gb_spass_murmel.js';
import { P } from '../game/walkable.js';
import { GGSPASS } from './gg_spass.js';
import { GGSPKLANG } from './gg_spass_klang.js';
export const GGSPMURMEL = (() => {
  const ABSTAND = 3.2, // s between two balls: never two in the bowl's hole at once
    S = { los: 0, toene: 0, angekommen: 0, kanon: 0 };
  const name = i => 'murmel' + i,
    laufVon = X => X.z.L || (X.z.L = M.laufVon(X.sp.plan)),
    warten = X => X.z.K.filter(k => k.st === 'wartet'),
    rollen = X => X.z.K.filter(k => k.st === 'rollt'),
    liegen = X => X.z.K.filter(k => k.st === 'liegt');
  // the ball i set at a place of the thing's frame, rolled on by w (its top goes ahead)
  const setze = (X, i, p, w = 0, skala = 1) => X.dreh(name(i), M.wartet(X.sp.plan, i), p, -w, 'y', skala);
  // the waiting ones: u counts places behind the gate (0: the next to go), beyond the log's end they are still in the pail
  function reihe(X, k) {
    if (k.u > 6.6) return void setze(X, k.i, M.wartet(X.sp.plan, 6), 0, 0.001);
    const q = M.wartet(X.sp.plan, k.u);
    setze(X, k.i, q, (q[0] - M.wartet(X.sp.plan, k.i)[0]) / M.RB);
  }
  function tor(X, a) {
    const o = [X.sp.plan.tor - 0.01, 0, M.grund(X.sp.plan.rinnen[0], X.sp.plan.tor) + 0.103];
    X.dreh('tor', o, o, a, 'y');
  }
  function hoere(X, e) {
    const [, art, v, x] = e,
      q = X.welt(x === undefined ? X.sp.plan.xF : x, art === 'ton' ? X.sp.plan.yT : 0),
      spiele = (a, o) => GGSPKLANG.spiele(a, q[0], q[1], o);
    if (art === 'ton') {
      S.toene++;
      spiele('klangholz', { vol: 0.9, rate: Math.pow(2, M.halb(X.sp.plan.noten[v]) / 12), ref: 14 });
    } else if (art === 'murmel') spiele('murmel', { vol: Math.min(1, 0.25 + v * 0.55) });
    else if (art === 'holz') spiele('holz', { vol: Math.min(0.9, 0.2 + v * 0.5), rate: 1.25 });
    else if (art === 'glocke') {
      X.z.schlag = 0;
      spiele('glocke', { vol: 0.8, f: 1568, ref: 16 });
    } else if (art === 'eimer') spiele('eimer', { vol: 0.9 });
    else if (art === 'los') spiele('holz', { vol: 0.35, rate: 1.9 });
  }
  function bewege(X) {
    if (GGSPASS.LAUF.has(X)) return;
    const Pl = X.sp.plan,
      L = laufVon(X),
      ton = GGSPKLANG.schleife('rollen');
    X.laeuft(dt => {
      const d = Math.min(dt, 0.1);
      let laut = 0,
        wo = null,
        lebt = 0,
        treppe = 0;
      X.z.seit += d;
      for (const k of X.z.K) {
        if (k.st === 'wartet') {
          // rolling up to the gate
          if (k.u > k.soll) {
            lebt++;
            const vor = k.u;
            k.u = Math.max(k.soll, k.u - d * 7);
            reihe(X, k);
            if (vor > 6.6 && k.u <= 6.6) {
              const q = X.welt(M.wartet(Pl, 6)[0], 0);
              GGSPKLANG.spiele('murmel', q[0], q[1], { vol: 0.5, rate: 0.95 + 0.03 * k.i });
            }
          }
          continue;
        }
        if (k.st !== 'rollt') continue;
        lebt++;
        const t0 = k.t,
          a = M.wo(L, t0);
        k.t += d;
        while (k.e < L.ev.length && L.ev[k.e][0] <= k.t) hoere(X, L.ev[k.e++]);
        const b = M.wo(L, k.t),
          p = [b[0], b[1], b[2]];
        // in the pail it rolls to a place of its own
        const u = (k.t - (L.dauer - 0.12)) / 0.5;
        if (u > 0) {
          const z = M.ruht(Pl, k.platz),
            e = Math.min(1, u),
            f = e * e * (3 - 2 * e);
          for (let i = 0; i < 3; i++) p[i] += (z[i] - p[i]) * f;
          if (u >= 1) {
            k.st = 'liegt';
            S.angekommen++;
            fertig(X);
          }
        }
        setze(X, k.i, p, b[3]);
        if (k.t > L.treppe[0] && k.t < L.treppe[1]) treppe++;
        // how loud it rolls: its speed, on the bars it hardly touches the wood
        const v = Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(1e-3, d),
          l = k.t < L.schale[1] ? v : k.t < L.treppe[0] ? v * 0.6 : 0;
        if (l > laut) {
          laut = l;
          wo = { p, v, schale: k.t > L.schale[0] };
        }
      }
      if (treppe > 1) X.z.kanon = true;
      if (ton) {
        const q = wo ? X.welt(wo.p[0], wo.p[1]) : [P.x, P.y];
        ton.setze(Math.min(1, laut) * 0.75, wo ? (wo.schale ? 0.85 : 0.7) + wo.v * 0.35 : 0.8, q[0], q[1]);
      }
      // the rocker: up in front, down behind, and back
      if (X.z.seit < 0.7) {
        lebt++;
        tor(X, 0.3 * Math.sin(Math.PI * Math.min(1, X.z.seit / 0.65)));
      } else if (X.z.torAuf) {
        X.z.torAuf = false;
        tor(X, 0);
      }
      // the bell swings on its stick
      if (X.z.schlag !== null) {
        X.z.schlag += d;
        const s = X.z.schlag,
          g = [Pl.xE + 0.052, Pl.yT, Pl.zE - 0.115];
        if (s < 2.6) {
          lebt++;
          X.dreh('glocke', g, g, 0.2 * Math.exp(-s * 1.8) * Math.sin(s * 21), 'y');
        } else {
          X.z.schlag = null;
          X.zurueck('glocke');
        }
      }
      if (lebt) return;
      if (ton) ton.aus();
      X.laeuft(null);
    });
  }
  function fertig(X) {
    if (rollen(X).length) return;
    if (X.z.kanon) {
      S.kanon++;
      GGSPASS.denke('Ein Kanon. Das hätte ihm gefallen.', 4200);
    } else if (!X.z.gesagt) {
      X.z.gesagt = true;
      GGSPASS.denke('Johann Sebastian Bach, 1723. Die Fassung für Holzkugel ist neu.', 5200);
    }
    X.z.kanon = false;
  }
  function los(X) {
    const W = warten(X).sort((a, b) => a.u - b.u),
      k = W[0];
    if (!k || X.z.seit < ABSTAND || k.u > 0.05) return false;
    Object.assign(k, { st: 'rollt', t: 0, e: 0, platz: X.z.K.filter(q => q.st !== 'wartet').length });
    W.slice(1).forEach((q, n) => (q.soll = n));
    X.z.seit = 0;
    X.z.torAuf = true;
    S.los++;
    bewege(X);
    return true;
  }
  // the pail is carried up and emptied into the first log: one after the other they roll to the gate
  function hoch(X) {
    const n = warten(X).length;
    liegen(X).forEach((k, i) => Object.assign(k, { st: 'wartet', soll: n + i, u: 8 + i * 1.6 }));
    for (const k of warten(X)) reihe(X, k);
    const q = X.welt(M.wartet(X.sp.plan, 6)[0], 0);
    GGSPKLANG.spiele('eimer', q[0], q[1], { vol: 0.5, rate: 1.2 });
    bewege(X);
  }
  GGSPASS.art('murmelbahn', {
    melde(X) {
      const Pl = X.sp.plan;
      X.z = { K: [], seit: 99, torAuf: false, schlag: null, kanon: false, gesagt: false, L: null };
      for (let i = 0; i < M.KUGELN; i++) X.z.K.push({ i, st: 'wartet', u: i, soll: i, t: 0, e: 0, platz: 0 });
      return [
        {
          r: 1.35,
          prio: 0.1,
          gest3: 'interact',
          pos: () => {
            const q = X.welt(Pl.tor - 0.05, 0.2);
            return [q[0], q[1], X.hoch(1.3)];
          },
          label: () =>
            X.z.seit < ABSTAND
              ? null
              : warten(X).some(k => k.u < 0.05)
                ? rollen(X).length
                  ? 'Noch eine hinterher'
                  : 'Kugel loslassen'
                : null,
          run: () => los(X),
        },
        {
          r: 1.25,
          pos: () => {
            const q = X.welt(X.sp.eimer[0], X.sp.eimer[1]);
            return [q[0], q[1], X.hoch(0.4)];
          },
          label: () => (liegen(X).length && !rollen(X).length ? 'Kugeln nach oben tragen' : null),
          holdLabel: 'Eimer hochtragen …',
          hold: 1.3,
          run: () => hoch(X),
        },
        {
          // … and up there, when no ball is left: they are fetched from there too
          r: 1.35,
          pos: () => {
            const q = X.welt(Pl.tor - 0.05, 0.2);
            return [q[0], q[1], X.hoch(1.3)];
          },
          label: () => (!warten(X).length && !rollen(X).length ? 'Kugeln aus dem Eimer holen' : null),
          holdLabel: 'Eimer holen …',
          hold: 1.8,
          run: () => hoch(X),
        },
      ];
    },
  });
  return { S, los, hoch, ABSTAND };
})();
window.GGSPMURMEL = GGSPMURMEL;
