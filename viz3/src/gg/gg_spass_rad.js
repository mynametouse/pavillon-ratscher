// ===================== natur-spass 14: turning the tap on (GGSPASS art 'glockenrad') =====================
// E at the tap: the water climbs the pipe, runs down the flume, falls into the first bucket – and for a moment nothing happens. Then the wheel gives way,
// the cogs clatter, the drum lifts its hammers one after another. The wheel is worked out bucket by bucket (gb_spass_rad.js schritt); the drum
// follows its cogs, the hammers their pins, the drops the buckets they fall from. The tap closed, the flume runs dry and the wheel stops where
// it stops. Nobody near: it waits.
import * as THREE from 'three';
import { GBSPRAD as R } from '../gbau/gb_spass_rad.js';
import { GB3D } from '../gbau/gb_3d.js';
import { P } from '../game/walkable.js';
import { GGSPASS } from './gg_spass.js';
import { GGSPKLANG } from './gg_spass_klang.js';
export const GGSPRAD = (() => {
  const FERN = 38, // m: farther away it stands still
    TROPFEN = 64,
    AUS = 0.36, // rad: how far a pin swings a hammer back
    S = { toene: 0, w: 0, runden: 0, gespielt: [] };
  const klemm = (v, a, b) => Math.max(a, Math.min(b, v)),
    zeig = (X, name, an) => {
      for (const m of X.teile(name)) m.visible = an;
    };
  // ---- the water in the air and in the buckets: two small meshes of our own while it runs ----
  function wasser(X) {
    if (X.z.nass) return X.z.nass;
    const mach = (n, m) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
        for (let i = 0; i < n; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
        const me = new THREE.Mesh(g, GB3D.mat(m, { farbe: 'natur' }));
        me.frustumCulled = false;
        me.userData.noMerge = true;
        X.L.group.add(me);
        return me;
      },
      T = [];
    for (let i = 0; i < TROPFEN; i++) T.push({ da: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0 });
    return (X.z.nass = { T, tropfen: mach(TROPFEN * 6, 'fun_strahl'), eimer: mach(R.N * 6, 'wasser') });
  }
  function trocken(X) {
    const N = X.z.nass;
    if (!N) return;
    X.z.nass = null;
    for (const m of [N.tropfen, N.eimer]) {
      X.L.group.remove(m);
      m.geometry.dispose();
    }
  }
  // the level in every bucket that holds something: a small quad, always level
  function eimer(X) {
    const Pl = X.sp.plan,
      Sr = X.z.S,
      p = X.z.nass.eimer.geometry.attributes.position,
      b = R.B / 2 - 0.004;
    for (let i = 0; i < R.N; i++) {
      const f = Sr.m[i] / Sr.voll,
        a = R.lage(Sr, i) + 0.2,
        q = Pl.R - R.KRANZ * 0.5,
        y = Pl.yA + q * Math.sin(a) + 0.01,
        z = Pl.zA + q * Math.cos(a) + (f - 0.62) * 0.1,
        // near the top the boards stand before and behind it, half way down the floor and the open side
        l = f > 0.02 ? 0.5 * (0.13 + 0.07 * Math.abs(Math.cos(a))) * Math.min(1, f * 4) : 0;
      [
        [-b, -l],
        [b, -l],
        [b, l],
        [-b, -l],
        [b, l],
        [-b, l],
      ].forEach(([u, v], k) => p.setXYZ(i * 6 + k, Pl.xw + u, z, -(y + v)));
    }
    p.needsUpdate = true;
  }
  function tropfen(X, dt) {
    const Pl = X.sp.plan,
      Sr = X.z.S,
      { T, tropfen: me } = X.z.nass,
      p = me.geometry.attributes.position;
    // so many come loose as litres ran out of the buckets
    X.z.soll = Math.min(9, (X.z.soll || 0) + Sr.weg * 150);
    let lebt = 0;
    for (const t of T) {
      if (!t.da && X.z.soll >= 1) {
        X.z.soll--;
        // from a bucket that is just emptying: over its front edge
        const a = 1.5 + Math.random() * 0.95,
          v = Sr.w * Pl.R;
        Object.assign(t, {
          da: true,
          x: Pl.xw + (Math.random() - 0.5) * (R.B - 0.03),
          y: Pl.yA + (Pl.R - 0.01) * Math.sin(a) + 0.01,
          z: Pl.zA + (Pl.R - 0.01) * Math.cos(a),
          vx: (Math.random() - 0.5) * 0.16,
          vy: v * Math.cos(a) + 0.05 + Math.random() * 0.16,
          vz: -v * Math.sin(a) - Math.random() * 0.25,
          r: 0.0035 + 0.004 * Math.random(),
        });
      }
      if (!t.da) continue;
      t.vz -= 9.81 * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.z += t.vz * dt;
      if (t.z < Pl.spiegel) t.da = false;
      else lebt++;
    }
    T.forEach((t, i) => {
      // a drop: two crossed slivers, drawn out by its speed
      const l = t.da ? t.r + Math.min(0.05, -t.vz * 0.011) : 0,
        b = t.da ? t.r : 0;
      [
        [-b, 0, 0],
        [b, 0, 0],
        [0, 0, 2 * l],
        [0, -b, 0],
        [0, b, 0],
        [0, 0, 2 * l],
      ].forEach(([u, v, w], k) => p.setXYZ(i * 6 + k, t.x + u, t.z + w, -(t.y + v)));
    });
    p.needsUpdate = true;
    return lebt;
  }
  // the water in the flume: front 0 … 1 how far it has come, voll 0 … 1 how full it is
  function rinne(X) {
    const Z = X.z,
      Pl = X.sp.plan,
      da = Z.front > 0 && Z.voll > 0.02;
    zeig(X, 'lauf', da);
    zeig(X, 'fall', Z.front >= 1 && Z.voll > 0.25);
    zeig(X, 'strahl', Z.auf > 0.4 && Z.steigt > 0.75);
    if (!da) return;
    if (Z.front >= 1 && Z.voll >= 1) {
      if (Z.krumm) X.gerade('lauf');
      Z.krumm = false;
      return;
    }
    Z.krumm = true;
    const yf = Pl.y0 + (Pl.yL - Pl.y0) * Z.front;
    X.biege('lauf', (x, y, z, o) => {
      const v = Math.min(y, yf);
      o[0] = x;
      o[1] = v;
      // it sinks, and thins out towards its front
      o[2] = z - 0.03 * (1 - Z.voll) - (Z.front < 1 ? 0.026 * klemm(1 - (yf - v) / 0.35, 0, 1) : 0);
    });
  }
  function haemmer(X, dt, walze) {
    const Z = X.z,
      Pl = X.sp.plan,
      [gy, gz] = Pl.gelenk,
      W = [];
    let ruhig = true;
    for (let k = 0; k < 7; k++) {
      const h = R.hammer(walze, k),
        F = Z.F[k];
      // the pin has let go since the last picture: it falls, and rings
      if (h.seit < F.seit - 1e-6 && h.seit < 0.2 && Z.S.w > 0) {
        F.t = 0;
        const q = X.welt(Pl.xk(k), Pl.yA);
        GGSPKLANG.spiele('rohr', q[0], q[1], { vol: 0.75, rate: Math.pow(2, R.HALB[k] / 12), ref: 13 });
        S.toene++;
        S.gespielt.push(R.REIHE[k]);
        if (S.gespielt.length > 70) S.gespielt.shift();
      }
      F.seit = h.seit;
      F.t += dt;
      const t = F.t,
        fall =
          t < 0.05 ? 1 - (t / 0.05) ** 2 : t < 0.32 ? 0.13 * Math.abs(Math.sin((t - 0.05) * 11.6)) * (1 - t / 0.32) : 0;
      W.push(AUS * Math.max(Math.pow(h.hub, 0.85), fall));
      if (t < 5) ruhig = false;
    }
    const reihe = x => klemm(Math.round((x - Pl.xk(0)) / 0.08), 0, 6);
    X.biege('hammer', (x, y, z, o) => {
      const a = -W[reihe(x)],
        c = Math.cos(a),
        s = Math.sin(a),
        u = y - gy,
        v = z - gz;
      o[0] = x;
      o[1] = gy + u * c - v * s;
      o[2] = gz + u * s + v * c;
    });
    // the tubes swing a little on their cords
    const T = Z.F.map(F => (F.t > 0.05 ? -0.03 * Math.exp(-(F.t - 0.05) * 0.9) * Math.sin((F.t - 0.05) * 6.6) : 0));
    X.biege('rohre', (x, y, z, o) => {
      o[0] = x;
      o[1] = y + (Pl.zO + 0.055 - z) * T[reihe(x)];
      o[2] = z;
    });
    return ruhig;
  }
  function laufen(X) {
    if (GGSPASS.LAUF.has(X)) return;
    const Z = X.z,
      Pl = X.sp.plan,
      C = [0, Pl.yA, Pl.zA],
      D = [0, Pl.yA, Pl.zD],
      ha = X.sp.hahn,
      ton = GGSPKLANG.schleife('wasserrad'),
      wo = X.welt(Pl.xw, Pl.yA);
    wasser(X);
    X.laeuft(dt => {
      const d = Math.min(dt, 0.1);
      if (Math.hypot(P.x - wo[0], P.y - wo[1]) > FERN) {
        // (it goes on when somebody comes near again)
        if (ton) ton.aus();
        trocken(X);
        return void X.laeuft(null);
      }
      // the tap, the pipe, the flume
      Z.auf = klemm(Z.auf + (Z.an ? 3.4 : -3.4) * d, 0, 1);
      X.dreh('hahn', ha, ha, (Z.auf * Z.auf * (3 - 2 * Z.auf) * Math.PI) / 2, 'y');
      Z.steigt = klemm(Z.steigt + (Z.auf > 0.4 ? 1.1 : -1.6) * d, 0, 1);
      const zu = Z.steigt >= 1;
      if (zu) Z.front = Math.min(1, Z.front + (0.55 / (Pl.yL - Pl.y0)) * d);
      Z.voll = klemm(Z.voll + (zu ? 0.9 : Z.steigt < 0.7 ? -0.45 : 0) * d, 0, 1);
      if (Z.voll <= 0) Z.front = 0;
      rinne(X);
      // the wheel, the drum on its cogs
      const th0 = Z.S.th;
      R.schritt(Z.S, d, Z.front >= 1 ? R.QN * Z.voll : 0);
      S.w = Z.S.w;
      X.dreh('rad', C, C, -Z.S.th, 'x');
      const walze = Z.S.th / R.TRIEB;
      X.dreh('walze', D, D, walze, 'x');
      if (Math.floor(walze / 6.2832) !== Math.floor(th0 / R.TRIEB / 6.2832)) S.runden++;
      const ruhig = haemmer(X, d, walze);
      eimer(X);
      const n = tropfen(X, d);
      // the cogs clatter: one stave after the other
      const zahn = Math.floor((Z.S.th * 8) / 6.2832);
      if (zahn !== Z.zahn) {
        Z.zahn = zahn;
        const q = X.welt(Pl.xg, Pl.yA);
        GGSPKLANG.spiele('holz', q[0], q[1], { vol: 0.13, rate: 1.5 + 0.12 * (zahn & 1) });
        if (zahn % 8 === 0) GGSPKLANG.spiele('knarr', q[0], q[1], { vol: 0.2, rate: 0.75 });
      }
      if (ton)
        ton.setze(
          Math.min(1, Z.voll * (Z.front >= 1 ? 1 : 0.35) + Math.min(0.3, n * 0.02)) * 0.85,
          0.92 + 0.12 * Z.voll,
          wo[0],
          wo[1]
        );
      if (Z.an || Z.voll > 0 || Z.auf > 0 || Z.S.w || n || !ruhig) return;
      // (a hammer that a pin still holds up stays up)
      if (ton) ton.aus();
      trocken(X);
      X.laeuft(null);
    });
  }
  function hahn(X) {
    const Z = X.z,
      q = X.welt(X.sp.hahn[0], X.sp.hahn[1]);
    Z.an = !Z.an;
    GGSPKLANG.spiele('ratsche', q[0], q[1], { vol: 0.4, rate: Z.an ? 1.5 : 1.2 });
    if (Z.an && !Z.gesagt) {
      Z.gesagt = true;
      setTimeout(
        () =>
          Z.an && GGSPASS.denke('„Fuchs, du hast die Gans gestohlen.“ Der Dichter kam aus Goldlauter bei Suhl.', 5600),
        9000
      );
    }
    laufen(X);
  }
  GGSPASS.art('glockenrad', {
    melde(X) {
      X.z = {
        an: false,
        auf: 0,
        steigt: 0,
        front: 0,
        voll: 0,
        zahn: 0,
        S: R.neu(X.sp.plan.R),
        F: R.REIHE.map(() => ({ seit: 9, t: 99 })),
        nass: null,
        krumm: false,
        gesagt: false,
      };
      for (const n of ['lauf', 'fall', 'strahl']) zeig(X, n, false);
      return [
        {
          r: 1.5,
          prio: 0.1,
          gest3: 'interact',
          pos: () => {
            const q = X.welt(X.sp.hahn[0], X.sp.hahn[1] - 0.05);
            return [q[0], q[1], X.hoch(X.sp.hahn[2])];
          },
          label: () => (X.z.an ? 'Wasser abdrehen' : 'Wasser aufdrehen'),
          run: () => hahn(X),
        },
      ];
    },
    nah(X) {
      if ((X.z.an || X.z.S.w) && !GGSPASS.LAUF.has(X)) {
        const q = X.welt(0, 0);
        if (Math.hypot(P.x - q[0], P.y - q[1]) < FERN - 3) laufen(X);
      }
    },
    weg(X) {
      trocken(X);
    },
  });
  return { S, hahn };
})();
window.GGSPRAD = GGSPRAD;
