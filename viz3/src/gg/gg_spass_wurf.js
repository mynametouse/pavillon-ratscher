// ===================== natur-spass 6: loading, aiming, letting go (GGSPASS art 'katapult') =====================
// Behind the winch E: a pumpkin into the sling, the arm down, click by click. Then the whole frame follows one's look a little to both sides, Q
// puts another stone into the crate, E lets go. Arm, crate and sling move as gb_spass_rein.js works them out (schuss), the pumpkin flies its
// parabola with the air's drag until it meets the ground, a roof or the brook – and bursts. The distance is measured from the axle; a small flag
// stands where the farthest one landed (kept in this browser), nothing else counts it.
import * as THREE from 'three';
import { SAVE } from '../core/save.js';
import { scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GBSPREIN as R } from '../gbau/gb_spass_rein.js';
import { GBSPASS } from '../gbau/gb_spass.js';
import { GBSPFORM } from '../gbau/gb_spass_form.js';
import { GB3D } from '../gbau/gb_3d.js';
import { PLAY, SFX } from '../game/play.js';
import { P } from '../game/walkable.js';
import { GGSPASS } from './gg_spass.js';
import { GGSPKLANG } from './gg_spass_klang.js';
export const GGSPWURF = (() => {
  const RUHE = [Math.PI / 2, -Math.PI / 2, -Math.PI / 2],
    GRAD = Math.PI / 180,
    S = { weit: 0, wuerfe: 0, letzter: null, treffer: '' };
  const K = SAVE.key('pav-gg-spass-v1', {
    owner: 'gg/gg_spass_wurf',
    kind: 'json',
    def: null,
    check: v => v === null || (!!v && [v.w, v.x, v.y].every(Number.isFinite) && v.w > 0 && v.w < 200),
  });
  const klemm = R.klemm,
    diff = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
  // ---- the frame turned to aim: X.z.ziel degrees clockwise from how it is planned ----
  const rahmen = X => {
      const a = (X.az + X.z.ziel) * GRAD;
      return { cx: X.L.it.x, cy: X.L.it.y, c: Math.sin(a), s: Math.cos(a) };
    },
    welt = (X, lx, ly) => GB3D.toSite(rahmen(X), lx, ly),
    // the compass heading it throws to
    kurs = X => X.az + X.z.ziel - 90;
  function ziele(X, grad) {
    X.z.ziel = grad;
    X.L.group.rotation.y = -(X.az + grad - 90) * GRAD;
    X.L.group.updateMatrixWorld(true);
  }
  // ---- arm, crate, sling in the pose [a, b, c] (directions from the throw's own forward) ----
  function setze(X, a, b, c) {
    const M = X.sp.M,
      ca = Math.cos(a),
      sa = Math.sin(a),
      A = [0, M.yA, M.achse];
    X.dreh('arm', A, A, a - Math.PI / 2);
    X.dreh('korb', [0, M.yA, M.achse - M.kurz], [0, M.yA - M.kurz * ca, M.achse - M.kurz * sa], c + Math.PI / 2);
    X.dreh(
      'schlinge',
      [0, M.yA, M.achse + M.lang + 0.02],
      [0, M.yA + (M.lang + 0.02) * ca, M.achse + (M.lang + 0.02) * sa],
      b + Math.PI / 2
    );
    // the stones lie higher in a fuller crate
    X.z.pose = [a, b, c];
  }
  const weich = (a, b, x) => {
    const u = klemm((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
  // where the pouch lies while the arm comes down: it hangs along the arm, and below it sinks into the trough
  function beutel(M, a) {
    const s = (M.achse + M.lang * Math.sin(a) - M.boden) / M.schlinge,
      liegt = -Math.asin(klemm(s, -1, 1)),
      u = weich(0.72, 0.985, (a - RUHE[0]) / (R.gespannt(M) - RUHE[0]));
    return a - Math.PI + (liegt - a + Math.PI) * u;
  }
  // ---- the winch: seven pulls of a quarter turn each with both fists on its handles; while they reach for the next ones the pawl holds ----
  const ZUEGE = 7,
    VIERTEL = Math.PI / 2;
  // k: 0 … 1 of the whole → e how much is wound, th the drum's angle, h the angle of the hands, auf how far they are off the handles
  function zug(X, k) {
    const s = klemm((k - 0.07) / 0.92, 0, 1) * ZUEGE,
      i = Math.min(ZUEGE - 1, Math.floor(s)),
      u = s - i,
      z = weich(0, 0.66, u),
      r = i < ZUEGE - 1 ? weich(0.7, 1, u) : 0;
    return {
      e: (i + z) / ZUEGE,
      th: (i + z) * VIERTEL,
      h: X.sp.griff[2] + VIERTEL * (z - r),
      auf: Math.sin(Math.PI * r),
    };
  }
  // the drum turned by th, the rope from the roller to the arm at the angle a; k: how far its hook has come to the arm (0: it lies ready)
  function winde(X, th, a, k) {
    const M = X.sp.M,
      W = X.sp.winde,
      [, y0, z0] = X.sp.rolle,
      l = M.lang * 0.97,
      by = y0 + 0.14 + (M.yA + l * Math.cos(a) - 0.03 * Math.sin(a) - y0 - 0.14) * k,
      bz = z0 + (M.achse + l * Math.sin(a) + 0.03 * Math.cos(a) - z0) * k,
      L = Math.hypot(by - y0, bz - z0) || 1,
      u = [(by - y0) / L, (bz - z0) / L];
    X.dreh('winde', W, W, th % (2 * Math.PI));
    X.biege('zug', (x, y, z, o, m) => {
      const hook = m.userData.sp.endsWith(':stahl'),
        // along the rope and across it, from how it lies when nobody uses it
        t = hook ? L + (y - y0 - 0.14) : ((y - y0) / 0.14) * L,
        q = z - z0;
      o[0] = x;
      o[1] = y0 + u[0] * t - u[1] * q;
      o[2] = z0 + u[1] * t + u[0] * q;
    });
  }
  // whoever winds stands behind it, bent a little, both hands on the handles
  function haende(X, H, k) {
    const [gx, gr] = X.sp.griff,
      [, wy, wz] = X.sp.winde,
      r = gr + 0.05 * H.auf,
      c = Math.cos(H.h),
      s = Math.sin(H.h),
      p = x => {
        const q = welt(X, x, wy + r * c);
        return [q[0], q[1], X.hoch(wz + r * s)];
      },
      n = welt(X, 0, 0),
      v = welt(X, 0, c),
      d = [v[0] - n[0], v[1] - n[1], s];
    GGSPASS.arme(p(-gx), p(gx), {
      l: d,
      r: d,
      zu: 1 - 0.55 * H.auf,
      vor: 0.35,
      ell: [0.55, 0.8, 0.3],
      beuge: 0.38 * weich(0, 0.06, k) * (1 - weich(0.97, 1, k)),
    });
  }
  const kugelBei = (X, a, b) => {
    const p = R.kugel(X.sp.M, [a, b]);
    return [X.sp.M.yA + p[0], p[1]];
  };
  function kuerbis(X) {
    if (X.z.K) return X.z.K;
    const G = GGSPASS.mesh(
      [
        { t: 'form', art: 'kuerbis', m: 'fun_kuerbis', c: [0, 0, 0], r: X.sp.M.rk, sz: 1, k: 1 },
        { t: 'form', art: 'kuerbisstiel', m: 'fun_kuerbisstiel', c: [0, 0, 0], r: X.sp.M.rk, sz: 1, k: 1 },
      ],
      { schatten: true }
    );
    return (X.z.K = G);
  }
  function legKugel(X, a, b) {
    const p = kugelBei(X, a, b),
      q = welt(X, 0, p[0]);
    kuerbis(X).position.copy(V(q[0], q[1], X.hoch(p[1])));
  }
  // ---- loading ----
  const laden = {
    hold: X => (X.z.st === 'ruhe' ? 4.6 : 0),
    start(X) {
      const M = X.sp.M,
        q = R.ruhe(M),
        p = welt(X, 0, X.sp.winde[1] - 0.44);
      X.z.st = 'spannt';
      X.z.von = X.z.pose ? X.z.pose[0] : RUHE[0];
      X.z.klick = 0;
      setze(X, X.z.von, X.z.pose ? X.z.pose[1] % (2 * Math.PI) : RUHE[1], RUHE[2]);
      // the pumpkin first: it lies in the trough where the pouch will come down
      legKugel(X, q[0], q[1]);
      X.z.hin = { x: P.x, y: P.y, yaw: P.yaw, pitch: P.pitch, zx: p[0], zy: p[1], k: 0 };
      X.laeuft(() => {});
      if (SFX.pick) SFX.pick();
    },
    work(X, k) {
      const M = X.sp.M,
        a1 = R.gespannt(M),
        H = zug(X, k),
        a = X.z.von + (a1 - X.z.von) * H.e,
        h = X.z.hin;
      // a step up to the winch, the eyes on it
      if (h && h.k < 1) {
        h.k = weich(0, 0.07, k);
        P.x = h.x + (h.zx - h.x) * h.k;
        P.y = h.y + (h.zy - h.y) * h.k;
        P.yaw = h.yaw + diff(kurs(X), h.yaw) * h.k;
        P.pitch = h.pitch + (-16 - h.pitch) * h.k;
      }
      setze(X, a, beutel(M, a), RUHE[2]);
      winde(X, H.th, a, weich(0, 0.06, k));
      haende(X, H, k);
      // the pawl over the teeth of its wheel
      const n = Math.floor((H.th / VIERTEL) * 3 + 0.02);
      if (n > X.z.klick) {
        X.z.klick = n;
        const q = welt(X, 0, X.sp.winde[1]);
        GGSPKLANG.spiele('ratsche', q[0], q[1], { rate: 1 + H.e * 0.12 });
        if (n % 6 === 0) GGSPKLANG.spiele('knarr', q[0], q[1], { vol: 0.6 });
      }
    },
    cancel(X) {
      GGSPASS.arme(null);
      loesen(X);
    },
    run(X) {
      const M = X.sp.M,
        q = R.ruhe(M);
      GGSPASS.arme(null);
      setze(X, q[0], q[1], q[2]);
      winde(X, ZUEGE * VIERTEL, q[0], 1);
      legKugel(X, q[0], q[1]);
      X.z.st = 'bereit';
      zielen(X);
    },
  };
  // given up: the pumpkin out, the arm slowly up again
  function loesen(X) {
    if (X.z.st === 'ruhe') return;
    X.z.st = 'loest';
    GGSPASS.gib(X.z.K);
    X.z.K = null;
    const a0 = X.z.pose[0];
    let t = 0;
    X.laeuft(dt => {
      t += dt;
      const k = Math.min(1, t / 1.6),
        a = a0 + (RUHE[0] - a0) * k * k * (3 - 2 * k);
      setze(X, a, beutel(X.sp.M, a), RUHE[2]);
      winde(X, (ZUEGE * VIERTEL * (a - RUHE[0])) / (R.gespannt(X.sp.M) - RUHE[0]), a, 1 - weich(0.9, 1, k));
      if (k >= 1) ruhe(X);
    });
  }
  function ruhe(X) {
    setze(X, ...RUHE);
    X.zurueck('winde');
    X.gerade('zug');
    X.z.st = 'ruhe';
    X.laeuft(null);
  }
  // ---- aiming: the frame follows the look, slowly, at most 25° to either side ----
  function zielen(X) {
    let knarr = 0,
      fern = 0;
    GGSPASS.nutze({
      X,
      tat: () => 'Loslassen',
      finger: () => [
        ['Loslassen', 'e'],
        ['Mehr Steine', 'q'],
        ['Entladen', 'Escape'],
      ],
      ende: () => {
        if (X.z.st === 'bereit') loesen(X);
      },
      taste: (k, an) => {
        if (k === 'e' || k === 'enter') {
          if (an) los(X);
          return true;
        }
        if (k === 'q') {
          if (an) stein(X);
          return true;
        }
        return false;
      },
    });
    sag(X);
    X.laeuft(dt => {
      const d = Math.hypot(P.x - X.L.it.x, P.y - X.L.it.y);
      // walked off: nobody leaves a loaded one alone
      fern = d > 5 ? fern + dt : 0;
      if (fern > 1.2) return void GGSPASS.schluss();
      const w = diff(P.yaw, X.az - 90);
      if (Math.abs(w) < 75) {
        const soll = klemm(w, -25, 25),
          h = klemm(soll - X.z.ziel, -13 * dt, 13 * dt);
        if (Math.abs(soll - X.z.ziel) > 0.4) {
          ziele(X, X.z.ziel + h);
          legKugel(X, X.z.pose[0], X.z.pose[1]);
          knarr -= dt;
          if (knarr < 0) {
            knarr = 0.8 + Math.random() * 0.5;
            const q = welt(X, 0, 0);
            GGSPKLANG.spiele('knarr', q[0], q[1], { vol: 0.8, rate: 0.8 });
          }
        }
      }
    });
  }
  const VOLL = ['', 'wenig Steine', 'halb voll', 'gut gefüllt', 'randvoll'];
  function sag(X) {
    GGSPASS.hinweis(
      `Umschauen dreht das Gestell · Q legt Steine nach (${VOLL[X.z.n]}) · Esc entlädt`,
      `Umschauen dreht das Gestell · ${VOLL[X.z.n]}`
    );
  }
  function stein(X) {
    const alt = X.z.n;
    X.z.n = (alt % 4) + 1;
    // (only the layer one sees: up with every bucket, down when it is emptied)
    fuelle(X);
    const q = welt(X, 0, X.sp.M.yA);
    if (window.GGTON) window.GGTON.spiele('stein', [q[0], q[1], 1], { kg: 8 });
    GGSPKLANG.spiele('rums', q[0], q[1], { vol: 0.35, rate: 1.3 });
    sag(X);
  }
  function fuelle(X) {
    const h = 0.17 * 0.36 * X.sp.M.s * (X.z.n - X.sp.gewicht);
    X.biege('korb', (x, y, z, o, m) => {
      o[0] = x;
      o[1] = y;
      o[2] = z + (/w_stein/.test(m.userData.sp) ? h : 0);
    });
  }
  // ---- letting go ----
  function los(X) {
    if (X.z.st !== 'bereit') return;
    const W = GBSPASS.katapultWeit(X.L.B.o, X.z.n),
      M = Object.assign({}, W.M, { los: W.los }),
      Z = R.schuss(M),
      q = welt(X, 0, M.yA),
      k = kurs(X) * GRAD,
      f = [Math.sin(k), Math.cos(k)];
    X.z.st = 'wurf';
    X.gerade('zug');
    let t = 0,
      flug = null,
      rums = false,
      blick = { an: true, yaw: P.yaw, pitch: P.pitch };
    GGSPKLANG.spiele('wurf', q[0], q[1]);
    const hier = nahe(X, q, f);
    const wurf = {
      X,
      ende: () => {
        blick.an = false;
      },
      tick: null,
    };
    GGSPASS.schluss();
    GGSPASS.nutze(wurf);
    GGSPASS.hinweis(null);
    X.laeuft(dt => {
      const d0 = Math.min(dt, 0.1);
      t += d0;
      const p = R.pose(Z, t);
      setze(X, p[0], p[1], p[2]);
      if (!rums && t > Z.los.t * 0.86) {
        rums = true;
        GGSPKLANG.spiele('rums', q[0], q[1]);
      }
      if (!flug && t < Z.los.t) legKugel(X, p[0], p[1]);
      else if (!flug && X.z.K) {
        flug = { x: Z.los.p[0], z: Z.los.p[1], vx: Z.los.v[0], vz: Z.los.v[1], t: 0, k: R.griff(M.mk, M.rk), rot: 0 };
        fliege(t - Z.los.t);
      } else if (flug && X.z.K) fliege(d0);
      if (flug && blick.an) schau(blick, [q[0] + f[0] * flug.x, q[1] + f[1] * flug.x, X.hoch(flug.z)], d0);
      if (t >= Z.dauer - 1) {
        // the last degree, gently
        const e = klemm(t - Z.dauer + 1, 0, 1);
        setze(
          X,
          p[0] + (RUHE[0] - p[0]) * e,
          naechste(p[1]) + (RUHE[1] - naechste(p[1])) * e,
          p[2] + (RUHE[2] - p[2]) * e
        );
        if (e >= 1) {
          ruhe(X);
          if (GGSPASS.nutzung === wurf) GGSPASS.schluss();
        }
      }
    });
    function fliege(d) {
      const n = Math.max(1, Math.ceil(d / 0.004));
      for (let i = 0; i < n; i++) {
        const x0 = flug.x,
          z0 = flug.z;
        R.fliege(flug, d / n, flug.k);
        const wx = q[0] + f[0] * flug.x,
          wy = q[1] + f[1] * flug.x,
          boden = KERN.ground(wx, wy) || 0,
          wz = X.hoch(flug.z);
        const h = hier.find(e => wz < X.L.gz + e.h && wz > boden - 0.5 && e.drin(wx, wy));
        if (h || wz <= boden + M.rk * 0.8) {
          void x0;
          void z0;
          return auf(wx, wy, h ? wz : boden, flug, h);
        }
      }
      flug.rot += d * 7;
      const g = X.z.K;
      g.position.copy(V(q[0] + f[0] * flug.x, q[1] + f[1] * flug.x, X.hoch(flug.z)));
      g.rotation.set(flug.rot * 0.8, 0, flug.rot * 0.55);
    }
    function auf(x, y, z, F, h) {
      GGSPASS.gib(X.z.K);
      X.z.K = null;
      const w = Math.hypot(x - q[0], y - q[1]);
      S.weit = Math.round(w * 10) / 10;
      S.wuerfe++;
      S.letzter = { x, y, z, w: S.weit };
      S.treffer = h ? h.name : '';
      platze(x, y, z, [f[0] * F.vx, f[1] * F.vx, F.vz], M.rk);
      GGSPKLANG.spiele('platsch', x, y, { ref: 20 });
      if (h && h.glas) GGSPKLANG.spiele('klirr', x, y, { ref: 24 });
      const alt = SAVE.get(K),
        besser = !h && (!alt || w > alt.w + 0.05);
      if (besser) {
        const o = LAGE.an ? LAGE.zurueck(x, y) : [x, y];
        SAVE.set(K, { w: S.weit, x: Math.round(o[0] * 100) / 100, y: Math.round(o[1] * 100) / 100 });
        fahne();
      }
      GGSPASS.denke(spruch(S.weit, h, besser, alt), 5200);
      KERN.emit('spass:wurf', { weit: S.weit, treffer: S.treffer });
      setTimeout(() => {
        if (GGSPASS.nutzung === wurf) GGSPASS.schluss();
      }, 900);
    }
  }
  const naechste = b => {
    // the sling's direction without its full turns
    let v = b;
    while (v < -Math.PI * 1.5) v += 2 * Math.PI;
    while (v > Math.PI / 2) v -= 2 * Math.PI;
    return v;
  };
  const de = v => v.toFixed(1).replace('.', ',');
  function spruch(w, h, besser, alt) {
    if (h && h.glas) return `Klirr. ${de(w)} m – und das war eine Scheibe vom Gewächshaus. Nächstes Mal weiter links.`;
    if (h) return `${de(w)} m – Volltreffer: ${h.name}. Das war nicht das Ziel.`;
    if (besser && alt) return `${de(w)} m! So weit flog noch keiner. Das Fähnchen wandert mit.`;
    if (besser) return `${de(w)} m. Ein Fähnchen steckt, wo er lag.`;
    return [
      `${de(w)} m. Den Rest holen die Amseln.`,
      `${de(w)} m – im Frühjahr wachsen dort Kürbisse.`,
      `${de(w)} m. Bis zum Fähnchen fehlen ${de(Math.max(0.1, alt ? alt.w - w : 0.1))} m.`,
    ][S.wuerfe % 3];
  }
  // the view follows the pumpkin until the mouse says otherwise
  function schau(b, p, dt) {
    if (Math.abs(diff(P.yaw, b.yaw)) > 1.5 || Math.abs(P.pitch - b.pitch) > 1.5) return void (b.an = false);
    const dx = p[0] - P.x,
      dy = p[1] - P.y,
      d = Math.hypot(dx, dy) || 1,
      k = 1 - Math.exp(-dt * 4.5),
      y = Math.atan2(dx, dy) / GRAD,
      n = klemm(Math.atan2(p[2] - P.feet - P.eyeH, d) / GRAD, -40, 48);
    P.yaw += diff(y, P.yaw) * k;
    P.pitch += (n - P.pitch) * k;
    b.yaw = P.yaw;
    b.pitch = P.pitch;
  }
  // what stands in the way: planned things and the buildings of today near the line, [{ name, h, drin(x, y), glas }]
  function nahe(X, q, f) {
    const out = [],
      an = (x, y, r) => {
        const dx = x - q[0],
          dy = y - q[1],
          l = dx * f[0] + dy * f[1];
        return l > 1 && Math.abs(dx * f[1] - dy * f[0]) < r;
      };
    for (const [id, L] of GB3D.LIVE) {
      if (id === X.id || !L.group.visible || L.B.facts.flaeche || L.B.facts.first < 0.6) continue;
      const F = L.B.foot,
        r = L.r;
      if (!an(L.it.x, L.it.y, Math.hypot(F.hx, F.hy) + 1)) continue;
      out.push({
        name: L.B.facts.name,
        h: L.B.facts.first,
        glas: !!L.B.facts.glas,
        drin: (x, y) => {
          const dx = x - r.cx,
            dy = y - r.cy;
          return Math.abs(dx * r.c + dy * r.s) < F.hx && Math.abs(-dx * r.s + dy * r.c) < F.hy;
        },
      });
    }
    const site = window.GPLAN && window.GPLAN.site ? window.GPLAN.site() : null;
    for (const b of (site && site.buildings) || []) {
      // (the pavilion of the plan stands only in its building phases)
      if (b.key === 'pavillon' && !((window.PHASE | 0) > 0)) continue;
      const m = b.foot.reduce((s, p) => [s[0] + p[0] / b.foot.length, s[1] + p[1] / b.foot.length], [0, 0]);
      if (!an(m[0], m[1], 8)) continue;
      out.push({ name: b.name, h: b.h, glas: b.key === 'greenhouse', drin: (x, y) => inP([x, y], b.foot) });
    }
    return out;
  }
  const inP = (p, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i],
        b = poly[j];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  // ---- the burst: pieces of rind with their flesh and a handful of seeds thrown on, they roll to rest and lie there for a while ----
  const RESTE = [];
  // an uneven piece of the shell about its own middle: skin outside, a thumb of flesh below it, the broken edge – { haut, fleisch } as triangles
  function stueck(r, rnd, i) {
    const n = 6 + (i % 3),
      a0 = rnd() * 6.283,
      t0 = -0.85 + rnd() * 1.75,
      w = 0.36 + rnd() * 0.36,
      auf = (a, t, q) => {
        const tal = Math.pow(Math.abs(Math.cos(a * 6)), 0.55),
          k = Math.pow(Math.max(0.02, Math.cos(t)), 0.7) * (0.885 + 0.125 * tal) * r * q;
        return [Math.cos(a) * k, Math.sin(a) * k, r * 0.78 * Math.sin(t) * q];
      },
      ecke = [];
    for (let k = 0; k < n; k++) {
      const v = ((k + 0.5 * rnd()) / n) * 6.283,
        l = w * (0.62 + rnd() * 0.62);
      ecke.push([
        a0 + (Math.cos(v) * l) / Math.max(0.4, Math.cos(t0)),
        Math.max(-1.5, Math.min(1.5, t0 + Math.sin(v) * l)),
      ]);
    }
    const m = auf(a0, t0, 0.9),
      { sub, eins, cross, add, mul } = GBSPFORM.v,
      H = GBSPFORM.sammler(),
      F = GBSPFORM.sammler(),
      aus = eins(m),
      P = ecke.map(([a, t]) => sub(auf(a, t, 1), m)),
      // the flesh breaks farther in
      Q = ecke.map(([a, t]) => sub(auf(a0 + (a - a0) * 0.84, t0 + (t - t0) * 0.84, 0.79), m)),
      pm = sub(auf(a0, t0, 1), m),
      qm = sub(auf(a0, t0, 0.77), m),
      uv = ([a, t]) => [a / 6.283, 0.5 + t / Math.PI];
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n,
        nk = q => eins(add(q, mul(aus, r * 0.9)));
      H.drei(pm, P[k], P[j], aus, nk(P[k]), nk(P[j]), uv([a0, t0]), uv(ecke[k]), uv(ecke[j]));
      const ni = mul(aus, -1);
      F.flach(qm, Q[k], Q[j], ni, [0.5, 0.5], [k * 0.2, 0], [k * 0.2 + 0.2, 0]);
      const seite = eins(add(P[k], P[j])),
        nr = eins(cross(sub(P[j], P[k]), sub(Q[k], P[k]))),
        s = GBSPFORM.v.dot(nr, seite) < 0 ? -1 : 1;
      F.viereck(P[k], P[j], Q[j], Q[k], mul(nr, s), [0, 0], [0.4, 0], [0.4, 0.3], [0, 0.3]);
    }
    return { haut: H.fertig(), fleisch: F.fertig() };
  }
  function platze(x, y, z, v, r) {
    while (RESTE.length > 2) RESTE.shift().weg();
    const N = 21,
      kern = 30,
      T = [],
      haut = [],
      fleisch = [],
      saat = [];
    let seed = 17 + S.wuerfe * 31;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < N + kern; i++) {
      const w = rnd() * 6.283,
        // most of it stays near, a few pieces skid on the way it flew
        u = i < N ? 0.35 + rnd() * rnd() * 2.1 : 0.5 + rnd() * rnd() * 3.2,
        mit = 0.08 + 0.2 * rnd();
      T.push({
        p: new THREE.Vector3(x + Math.cos(w) * r * 0.5, z + r * (0.5 + rnd() * 0.6), -(y + Math.sin(w) * r * 0.5)),
        v: new THREE.Vector3(v[0] * mit + Math.cos(w) * u, 0.5 + rnd() * 1.7, -(v[1] * mit + Math.sin(w) * u)),
        r: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6),
        w: new THREE.Vector3(rnd() * 14 - 7, rnd() * 14 - 7, rnd() * 14 - 7),
        ruht: false,
      });
      if (i < N) {
        const q = stueck(r, rnd, i);
        haut.push(q.haut);
        fleisch.push(q.fleisch);
      } else {
        // a seed: a small flat almond
        const l = 0.0085,
          b = 0.0045,
          d = 0.0016,
          e = [
            [-l, 0, 0],
            [0, 0, b],
            [l, 0, 0],
            [0, 0, -b],
          ],
          pos = [];
        for (let k = 0; k < 4; k++)
          for (const s of [1, -1]) {
            const p = e[k],
              q = e[(k + 1) % 4];
            pos.push(...(s > 0 ? [0, d, 0, ...p, ...q] : [0, -d, 0, ...q, ...p]));
          }
        saat.push({ pos: new Float32Array(pos), uv: new Float32Array((pos.length / 3) * 2) });
      }
    }
    const G = new THREE.Group(),
      netz = (L, m, i0) => {
        const n = L.reduce((s, a) => s + a.pos.length, 0),
          g = new THREE.BufferGeometry(),
          uv = new Float32Array((n / 3) * 2);
        let o = 0;
        for (const a of L) {
          uv.set(a.uv, o);
          o += a.uv.length;
        }
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        const me = new THREE.Mesh(g, GB3D.mat(m, { farbe: 'natur' }));
        me.frustumCulled = false;
        me.receiveShadow = true;
        me.userData.noMerge = true;
        G.add(me);
        return { g, L, i0 };
      },
      M = [netz(haut, 'fun_kuerbis', 0), netz(fleisch, 'fun_fleisch', 0), netz(saat, 'fun_kern', N)];
    G.userData.noMerge = true;
    scene.add(G);
    const e = new THREE.Vector3(),
      schreib = k => {
        for (const { g, L, i0 } of M) {
          const p = g.attributes.position;
          let j = 0;
          L.forEach((a, i) => {
            const t = T[i0 + i];
            for (let q = 0; q < a.pos.length; q += 3) {
              e.set(a.pos[q], a.pos[q + 1], a.pos[q + 2])
                .multiplyScalar(k)
                .applyEuler(t.r)
                .add(t.p);
              p.setXYZ(j++, e.x, e.y, e.z);
            }
          });
          p.needsUpdate = true;
          g.computeVertexNormals();
        }
      };
    let t = 0,
      still = false;
    const ab = KERN.tick(dt => {
      t += dt;
      const h = Math.min(dt, 0.05);
      if (!still) {
        still = true;
        for (const q of T) {
          if (q.ruht) continue;
          still = false;
          q.v.y -= 9.81 * h;
          q.p.addScaledVector(q.v, h);
          q.r.x += q.w.x * h;
          q.r.y += q.w.y * h;
          q.r.z += q.w.z * h;
          const b = (KERN.ground(q.p.x, -q.p.z) || 0) + 0.012;
          if (q.p.y < Math.max(b, z > b + 0.5 && t < 0.4 ? z : b)) {
            q.p.y = b;
            q.v.y *= -0.24;
            q.v.x *= 0.45;
            q.v.z *= 0.45;
            q.w.multiplyScalar(0.4);
            if (Math.abs(q.v.y) < 0.35) q.ruht = true;
          }
        }
        schreib(1);
        markDirty();
      } else if (t > 75) {
        // the blackbirds have been there
        const k = Math.max(0, 1 - (t - 75) / 3);
        schreib(k);
        markDirty();
        if (k <= 0) rest.weg();
      }
    }, 'gg/gg_spass_wurf:rest');
    const rest = {
      weg() {
        ab();
        scene.remove(G);
        for (const { g } of M) g.dispose();
        const i = RESTE.indexOf(rest);
        if (i >= 0) RESTE.splice(i, 1);
        markDirty();
      },
    };
    schreib(1);
    RESTE.push(rest);
  }
  // ---- the flag of the farthest throw: a hazel stick with a strip of cloth, while a trebuchet stands ----
  let FAHNE = null;
  function fahne() {
    GGSPASS.gib(FAHNE);
    FAHNE = null;
    const b = SAVE.get(K);
    if (!b || ![...GGSPASS.DA.values()].some(X => X.sp.art === 'katapult')) return;
    const [x, y] = LAGE.an ? LAGE.nach(b.x, b.y) : [b.x, b.y],
      z = KERN.ground(x, y) || 0;
    FAHNE = GGSPASS.mesh(
      [
        {
          t: 'stab',
          m: 'stiel',
          von: [x, y, z - 0.1],
          bis: [x + 0.03, y + 0.02, z + 1.05],
          q: [0.018, 0.018],
          rund: 6,
        },
        {
          t: 'prism',
          m: 'bl_rot',
          ax: 'y',
          a0: y + 0.012,
          a1: y + 0.018,
          poly: [
            [x + 0.03, z + 1.04],
            [x + 0.3, z + 0.95],
            [x + 0.03, z + 0.85],
          ],
        },
      ],
      { schatten: true }
    );
    markDirty(true);
  }
  GGSPASS.art('katapult', {
    melde(X) {
      X.z = { st: 'ruhe', ziel: 0, n: X.sp.gewicht, K: null, pose: RUHE.slice() };
      fahne();
      return [
        {
          r: 1.9,
          prio: 0.1,
          rMove: 1.4,
          pos: () => {
            const q = X.welt(0, X.sp.winde[1] - 0.25);
            return [q[0], q[1], X.hoch(0.9)];
          },
          label: () => (X.z.st === 'ruhe' || X.z.st === 'spannt' ? 'Kürbis laden' : null),
          holdLabel: 'Arm herunterwinden …',
          hold: () => laden.hold(X),
          start: () => laden.start(X),
          work: k => laden.work(X, k),
          cancel: () => laden.cancel(X),
          run: () => laden.run(X),
        },
      ];
    },
    weg(X) {
      GGSPASS.gib(X.z.K);
      X.z.K = null;
      setTimeout(fahne, 400);
    },
  });
  void PLAY;
  return { S, los, setze, ziele, kurs, nahe, fahne, bester: () => SAVE.get(K), RESTE };
})();
window.GGSPWURF = GGSPWURF;
