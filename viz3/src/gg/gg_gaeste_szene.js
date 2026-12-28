// ===================== natur-gaeste 5b: cars and bicycles, tents, games, the film, confetti (GGGASZENE) =====================
// What the moments of a party (gbau/gb_gaeste_programm.js) and the journey (gb_gaeste_anreise.js) need to be seen: the traffic's cars (verkehr/vk_modelle.js) roll up the lane with
// turning wheels, brake lamps and head lamps; bicycles lean where they were left; tents rise and glow while somebody inside has a light on; the blocks of Wikingerschach fall,
// the sticks fly; pot, notes and treasure; a sheet with a small silent film; balloons, confetti.
//   GGGASZENE.auf(P, F, z)     GGGASZENE.takt(dt, dunkel)     GGGASZENE.los(e): an event of the party that is to be seen     GGGASZENE.weg()
import * as THREE from 'three';
import { cam, scene, V } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { GGGADING as DING } from './gg_gaeste_dinge.js';
import { GGGASTIM as STIM } from './gg_gaeste_stimmung.js';
export const GGGASZENE = (() => {
  const S = { autos: 0, raeder: 0, zelte: 0, teile: 0, film: false };
  const RAD = Math.PI / 180;
  const VK = () => window.VKMOD || null; // the traffic's cars, loaded after this – where there is no traffic: fetched for the party (window.SITE.autos, grund/welt/autos.js)
  let G = null,
    P = null,
    F = null,
    boden = () => 0,
    t = 0;
  const WA = new Map(); // number of the vehicle → { m | o, spin, z }
  const setz = (o, x, y, z, az = 90) => {
    o.position.copy(V(x, y, z));
    o.rotation.y = (-(az - 90) * Math.PI) / 180;
    return o;
  };
  const da = (name, x, y, az, v, hoch = 0) => {
    const o = setz(DING.neu(name, v), x, y, boden(x, y) + hoch, az);
    G.add(o);
    return o;
  };
  // ---------------------------------------------------------------- cars, bicycles ----------------------------------------------------------------
  function wagen(dt, dunkel) {
    S.autos = S.raeder = 0;
    const K = VK();
    for (const A of F.autos) {
      if (!A.rad && !K) continue; // (not there yet: it appears where it is by then)
      let w = WA.get(A.nr);
      if (A.zust === 'fern') {
        if (!w && !A.rad && F.min > A.ab - 40) K.need(A.typ, 1);
        continue;
      }
      if (A.zust === 'weg') {
        if (w) {
          fort(w);
          WA.delete(A.nr);
          markDirty(true);
        }
        continue;
      }
      if (!w) {
        w = { spin: 0, v: 0 };
        if (A.rad) {
          w.o = DING.neu('rad', A.nr + Math.floor(A.rnd * 5));
          w.o.rotation.order = 'YXZ';
          scene.add(w.o);
        } else {
          w.m = K.make(A.typ, K.farbe(A.typ, A.rnd));
          if (!w.m) continue;
          w.m.g.rotation.order = 'YXZ';
        }
        WA.set(A.nr, w);
      }
      const a = A.az * RAD,
        sx = Math.sin(a),
        sy = Math.cos(a),
        steht = A.zust === 'steht';
      if (steht && w.ruht && w.az === A.az) {
        // (it stands: only its level of detail and its lamps still change)
        if (w.m) {
          K.place(w.m, Math.hypot(A.x - cam.position.x, A.y + cam.position.z));
          lampen(w, A, dunkel, 0);
        }
        if (A.rad) S.raeder++;
        else S.autos++;
        continue;
      }
      w.ruht = steht;
      w.az = A.az;
      const l = A.rad ? 0.5 : 1.3,
        zv = boden(A.x + sx * l, A.y + sy * l),
        zh = boden(A.x - sx * l, A.y - sy * l),
        g = A.rad ? w.o : w.m.g,
        cy = A.rad ? 0 : w.m.T.cy || 0;
      g.position.copy(V(A.x - sx * cy, A.y - sy * cy, (zv + zh) / 2));
      g.rotation.y = -a;
      g.rotation.x = Math.atan2(zv - zh, 2 * l);
      // (a bicycle leans on its stand, a car as the street does)
      g.rotation.z = A.rad ? (steht ? -0.09 : -A.lenk * 0.006) : Math.atan2(boden(A.x + sy * 0.75, A.y - sx * 0.75) - boden(A.x - sy * 0.75, A.y + sx * 0.75), 1.5); // prettier-ignore
      if (w.m) {
        w.spin += A.v * dt;
        K.place(w.m, Math.hypot(A.x - cam.position.x, A.y + cam.position.z));
        K.wheels(
          w.m,
          w.m.ax.map(q => w.spin / q.r),
          -A.lenk * RAD * 0.8
        );
        lampen(w, A, dunkel, A.v < w.v - 0.01 ? 1 : 0);
        w.v = A.v;
        S.autos++;
      } else S.raeder++;
      markDirty();
    }
    // (their soft shadows and the light of their lamps on the street: the traffic sees to it where there is any)
    if (K && !window.VERKEHR) K.tick(dunkel);
  }
  function lampen(w, A, dunkel, bremst) {
    const faehrt = A.zust !== 'steht' || A.t < 1.6 || A.drin.length === A.leute.length;
    const k = (dunkel && faehrt ? 1 : 0) + (bremst ? 2 : 0) + (!dunkel && faehrt ? 4 : 0);
    if (w.k === k) return;
    w.k = k;
    VK().lamps(w.m, { head: dunkel && faehrt ? 3.2 : 0, tail: dunkel && faehrt ? 1.4 : 0, brake: bremst ? 3.2 : 0, drl: !dunkel && faehrt ? 2.2 : 0 }); // prettier-ignore
    w.m.pool = dunkel && faehrt;
    markDirty();
  }
  function fort(w) {
    if (w.m) VK().free(w.m);
    if (w.o) scene.remove(w.o);
  }
  // ---------------------------------------------------------------- tents ----------------------------------------------------------------
  const ZE = [];
  function zelte(dunkel) {
    S.zelte = 0;
    F.zelte.forEach((z, i) => {
      let e = ZE[i];
      const an = z.auf > 0.01;
      if (!an) {
        if (e) e.o.visible = false;
        return;
      }
      if (!e) {
        e = ZE[i] = { o: da('zeltauf', z.x, z.y, z.az, i), auf: -1, h: -1 };
        DING.legt(e.o, boden, 1);
        e.schief = e.o.rotation.z;
        e.stoff = e.o.children.filter(m => /^stoff/.test(m.userData.teil)).map(m => m.material);
        e.stoff.forEach((m, k) =>
          m.emissive.setHex([[0x8fa050, 0xffb45a, 0x7fa4d6][i % 3], 0xffd9a0][k === 3 ? 1 : 0])
        );
      }
      S.zelte++;
      e.o.visible = true;
      if (e.auf !== z.auf) {
        // the poles go in: it rises, leans, stands
        e.auf = z.auf;
        const u = z.auf,
          w = u < 1 ? Math.sin(u * 26) * 0.06 * (1 - u) : 0;
        // (first the cloth lies flat on the grass)
        const hoch = Math.max(0, (u - 0.38) / 0.62);
        e.o.scale.set(0.82 + 0.18 * Math.min(1, u * 1.4), 0.035 + 0.965 * hoch * hoch * (3 - 2 * hoch) + w * hoch, 0.86 + 0.14 * Math.min(1, u * 1.4)); // prettier-ignore
        e.o.rotation.z = e.schief + w * 1.5 * hoch;
        markDirty(true);
      }
      // a lamp inside, until they sleep
      const wach = dunkel && F.eile === 1 && F.G.some(a => a.drin === 'zelt' && a.tun && a.tun.zelt === i),
        h = wach ? 1 : 0;
      if (e.h !== h) {
        e.h = h;
        e.stoff.forEach((m, k) => (m.emissiveIntensity = h * [0.34, 0.22, 0.12, 0.42][k]));
        STIM.helle('zelt' + i, h ? [{ a: 'hof', p: [z.x, z.y, boden(z.x, z.y) + 0.6], w: 2.2, h: 1.6, k: 0.16, c: 0xffa850, fl: 0.05, s: i * 0.3 }] : null, [{ p: [z.x, z.y, boden(z.x, z.y) + 0.7], cd: 5, w: 4, gr: 0.7, fl: 0.05, c: 0xffa850, s: i * 0.3 }]); // prettier-ignore
        markDirty(true);
      }
    });
  }
  // ---------------------------------------------------------------- the moments' things ----------------------------------------------------------------
  let MO = null; // { M, … }
  function momentWeg() {
    if (!MO) return;
    for (const o of MO.O) o.removeFromParent();
    if (MO.licht) STIM.helle('torte', null);
    MO = null;
    S.teile = 0;
    markDirty(true);
  }
  function moment(dt) {
    const M = F.M && !F.M.aus ? F.M : null;
    if (MO && MO.M !== M) {
      // (what lies on the grass after the game stays a moment longer)
      if (!M && MO.M.id === 'spiel' && t - (MO.ende || (MO.ende = t)) < 6) return;
      momentWeg();
    }
    if (!M) return;
    if (!MO) MO = { M, O: [], t };
    const f = MACH[M.id];
    if (f) f(M, MO, dt);
    S.teile = MO.O.length;
  }
  const neu = (Q, o) => (Q.O.push(o), o);
  const MACH = {
    spiel(M, Q) {
      if (!M.klotz) return;
      const z = Q.z ?? (Q.z = boden(M.ort.x, M.ort.y));
      void z;
      if (!Q.K) {
        Q.K = M.klotz.map(k => neu(Q, da('klotz', k.p[0], k.p[1], M.ort.az, 0)));
        Q.KO = neu(Q, da('koenig', M.koenig.p[0], M.koenig.p[1], M.ort.az, 0));
        for (const [u, v] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          // prettier-ignore
          const p = M.welt((u * M.ort.w) / 2, (v * M.ort.d) / 2);
          neu(Q, da('pflock', p[0], p[1], 0, 0));
        }
        Q.ST = [];
        for (const o of Q.O) o.rotation.order = 'YXZ';
      }
      // a block that was hit tips over, away from the thrower
      const kippt = (o, um, s) => {
        if (!um) return;
        const u = Math.min(1, (M.u - um) / 0.35),
          w = u * u * (Math.PI / 2 - 0.02);
        o.rotation.z = s * w;
        o.position.y = boden(o.position.x, -o.position.z) + Math.sin(w) * 0.037;
      };
      M.klotz.forEach((k, i) => kippt(Q.K[i], k.um, k.s ? -1 : 1));
      kippt(Q.KO, M.koenig.um, M.sieger ? 1 : -1);
      // the stick: up and down again, turning over itself
      const W = M.wurf;
      if (W) {
        const u = (M.u - W.t - 1) / 0.75;
        if (u >= 0) {
          if (!Q.flug || Q.flug.W !== W) {
            const o = neu(Q, DING.neu('wurfholz'));
            G.add(o);
            Q.flug = { W, o };
            Q.ST.push(o);
            if (Q.ST.length > 12) {
              const alt = Q.ST.shift();
              alt.removeFromParent();
              Q.O.splice(Q.O.indexOf(alt), 1);
            }
          }
          const v = Math.min(1, u),
            x = W.von[0] + (W.nach[0] - W.von[0]) * v,
            y = W.von[1] + (W.nach[1] - W.von[1]) * v,
            zb = boden(x, y);
          Q.flug.o.position.copy(V(x, y, zb + 0.025 + (1 - v) * 0.75 + Math.sin(v * Math.PI) * 1.05));
          Q.flug.o.rotation.set(v < 1 ? v * 14 : 0, W.t * 7.3, 0);
        }
      } else Q.flug = null;
      markDirty();
    },
    staendchen(M, Q, dt) {
      // the light of the candles goes with the cake
      const a = F.G[M.torte];
      if (!a || M.phase !== 'los') return;
      const an = !M.aus0 && a.traegt === 'torteK' && !a.drin;
      Q.dt = (Q.dt || 0) + dt;
      if (an && Q.dt > 0.12) {
        Q.dt = 0;
        const w = a.az * RAD,
          x = a.x + Math.sin(w) * 0.38,
          y = a.y + Math.cos(w) * 0.38,
          z = boden(a.x, a.y) + a.h * 0.68;
        Q.licht = STIM.helle('torte', [{ a: 'hof', p: [x, y, z + 0.12], w: 0.42, h: 0.42, k: 0.75, c: 0xffa850, fl: 0.25, s: 0.2 }], [{ p: [x, y, z + 0.2], cd: 6, w: 3.4, gr: 0.15, fl: 0.3, c: 0xff9c48, s: 0.2 }]); // prettier-ignore
      } else if (!an && Q.licht) {
        STIM.helle('torte', null);
        Q.licht = false;
        STIM.puff(a.x, a.y, boden(a.x, a.y) + a.h * 0.75, { gross: 0.35, s: 2.4, steigt: 0.35, dicht: 0.3 });
      }
    },
    // a board for each of them on the edge of the table
    schnippeln(M, Q) {
      if (Q.B || M.phase !== 'los' || !P.tisch) return;
      const z = STIM.tischZ() + 0.748;
      Q.B = M.bretter.map((p, i) => {
        const o = neu(Q, da('brett', p[0], p[1], P.tisch.az, i));
        o.position.y = z;
        return o;
      });
      markDirty(true);
    },
    topfschlagen(M, Q) {
      if (!M.topf) return;
      if (!Q.topf) Q.topf = neu(Q, da('topf', M.topf[0], M.topf[1], 40, 0));
      const h = M.getroffen ? Math.min(0.32, Math.max(0, M.u - M.getroffen - 1.2) * 0.5) : 0;
      Q.topf.position.copy(V(M.topf[0], M.topf[1], boden(M.topf[0], M.topf[1]) + h));
      Q.topf.rotation.z = h * 3;
    },
    schatzsuche(M, Q) {
      if (!Q.Z)
        Q.Z = M.T.map((q, i) => {
          const o = neu(Q, da(i === M.T.length - 1 ? 'truhe' : 'zettel', ...neben(q), 0, 0));
          o.lookAt(cam.position.x, o.position.y, cam.position.z);
          o.rotation.y += Math.PI;
          return o;
        });
      // the box is only seen when they have found it
      const tr = Q.Z[Q.Z.length - 1];
      tr.visible = !!M.schatz;
      if (M.schatz) tr.scale.setScalar(Math.min(1, 0.4 + (M.u - M.schatz) * 1.6));
    },
  };
  // beside the place where one stands before something, half way to it
  const neben = q => [q.zuP[0] + (q.x - q.zuP[0]) * 0.42, q.zuP[1] + (q.y - q.zuP[1]) * 0.42];
  // ---------------------------------------------------------------- the film ----------------------------------------------------------------
  let FI = null;
  function film(dt, dunkel) {
    const L = P.leinwand;
    if (!L) return;
    if (!FI) {
      FI = { an: false, u: 0, acc: 0 };
      const f = (L.az - 90) * RAD;
      if (!L.da) {
        FI.o = da('leinwand', L.x, L.y, L.az, 0);
        const px = L.x + Math.sin(f) * 2.1,
          py = L.y + Math.cos(f) * 2.1;
        FI.pr = da('projektor', px, py, L.az + 180, 0);
      }
    }
    const M = F.M,
      an = !!F.film && !!M && M.id === 'film';
    if (an !== FI.an) {
      FI.an = an;
      S.film = an;
      if (an && !FI.cv) {
        FI.cv = document.createElement('canvas');
        FI.cv.width = 512;
        FI.cv.height = 288;
        FI.c = FI.cv.getContext('2d');
        FI.tex = new THREE.CanvasTexture(FI.cv);
        FI.tex.colorSpace = THREE.SRGBColorSpace;
        FI.b = new THREE.Mesh(new THREE.PlaneGeometry(2.94, 1.654), new THREE.MeshBasicMaterial({ map: FI.tex, transparent: true })); // prettier-ignore
        FI.b.userData.noMerge = true;
        const f = (L.az - 90) * RAD;
        FI.b.position.copy(V(L.x + Math.sin(f) * 0.014, L.y + Math.cos(f) * 0.014, boden(L.x, L.y) + 1.52));
        FI.b.rotation.y = -f + Math.PI;
        G.add(FI.b);
      }
      if (FI.b) FI.b.visible = an;
      if (!an) STIM.helle('film', null);
      markDirty(true);
    }
    if (!an) return;
    FI.acc += dt;
    const d = Math.hypot(L.x - cam.position.x, L.y + cam.position.z);
    if (FI.acc < (d < 25 ? 0.07 : 0.2)) return;
    FI.acc = 0;
    DING.film(FI.c, Math.min(92, M.u), 512, 288);
    FI.tex.needsUpdate = true;
    const k = 0.8 + 0.2 * Math.sin(t * 11) * Math.sin(t * 3.7);
    if (dunkel) {
      const f = (L.az - 90) * RAD,
        p = [L.x + Math.sin(f) * 0.6, L.y + Math.cos(f) * 0.6, boden(L.x, L.y) + 1.5];
      STIM.helle('film', [{ a: 'hof', p, w: 0.02, h: 0.02, k: 0.01, c: 0xbfd0ff, fl: 0, s: 0 }], [{ p, cd: 15 * k, w: 8, gr: 1.2, fl: 0, c: 0xbccdf2, s: 0 }]); // prettier-ignore
    }
    markDirty();
  }
  // ---------------------------------------------------------------- confetti, a balloon that flies away ----------------------------------------------------------------
  let KO = [],
    BA = [];
  const KGEO = [];
  function konfetti(x, y, z, n = 42) {
    if (!KGEO.length)
      for (const f of [0xd8443a, 0xe7b43a, 0x3f7fb5, 0x5f9c57, 0xb566a4, 0xf5f0e2]) KGEO.push(DING.t(new THREE.BoxGeometry(0.03, 0.002, 0.018), f)); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const o = new THREE.Mesh(KGEO[i % KGEO.length], DING.M().matt),
        a = Math.random() * 6.283,
        v = 0.6 + Math.random() * 1.7;
      o.userData.noMerge = true;
      o.position.copy(V(x, y, z));
      o.rotation.set(Math.random() * 6, Math.random() * 6, 0);
      G.add(o);
      KO.push({ o, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2.2 + Math.random() * 2.1, w: 5 + Math.random() * 9, t: 0, z0: z - 1.5 }); // prettier-ignore
    }
  }
  function ballon(x, y, z, v = 0) {
    const f = [0xc9403a, 0x3f7fb5, 0xe7b43a, 0x5f9c57][v % 4],
      o = new THREE.Mesh(DING.t(new THREE.SphereGeometry(0.14, 16, 12).scale(1, 1.22, 1), f), DING.M().glanz);
    o.userData.noMerge = true;
    o.castShadow = true;
    o.position.copy(V(x, y, z));
    G.add(o);
    BA.push({ o, t: 0 });
  }
  function fliegt(dt) {
    for (const k of KO.slice()) {
      k.t += dt;
      const o = k.o;
      k.vy -= 5.2 * dt;
      // paper falls slowly and to and fro
      if (k.vy < -0.75) k.vy = -0.75;
      k.vx *= 1 - 1.4 * dt;
      k.vz *= 1 - 1.4 * dt;
      if (o.position.y > k.z0 + 0.01) {
        o.position.x += (k.vx + Math.sin(k.t * k.w) * 0.35) * dt;
        o.position.z += k.vz * dt;
        o.position.y = Math.max(k.z0 + 0.01, o.position.y + k.vy * dt);
        o.rotation.x += k.w * dt;
        o.rotation.z += k.w * 0.6 * dt;
      } else o.rotation.x = o.rotation.z = 0;
      if (k.t > 14) {
        o.removeFromParent();
        KO.splice(KO.indexOf(k), 1);
      }
    }
    for (const b of BA.slice()) {
      b.t += dt;
      b.o.position.y += Math.min(1.5, 0.3 + b.t * 0.4) * dt;
      b.o.position.x += (0.35 + Math.sin(b.t * 0.7) * 0.3) * dt;
      b.o.rotation.z = Math.sin(b.t * 1.3) * 0.15;
      if (b.t > 40) {
        b.o.removeFromParent();
        b.o.geometry.dispose();
        BA.splice(BA.indexOf(b), 1);
      }
    }
    if (KO.length || BA.length) markDirty();
  }
  // ---------------------------------------------------------------- all of it ----------------------------------------------------------------
  let BL = [];
  function auf(P1, F1, z) {
    weg();
    P = P1;
    F = F1;
    boden = z;
    t = 0;
    G = new THREE.Group();
    G.name = 'gartenfest szene';
    scene.add(G);
    // blankets round the fire and in front of the sheet
    let i = 0;
    for (const s of F.N.sitze)
      if (s.gast && s.art === 'boden') DING.legt(da('lager', s.x, s.y, s.yaw + 90, i++), z, 0.6);
    BL = (P.ballons || []).map(([x, y], k) => {
      const o = da('ballons', x, y, 0, k);
      o.userData.w = k * 1.7;
      return o;
    });
    if (P.klo) da('haeuschen', P.klo.x, P.klo.y, P.klo.az, 0);
    DING.sacht(G);
    if (!VK() && F.autos.some(A => !A.rad) && window.SITE.autos) window.SITE.autos().then(() => markDirty(true));
    markDirty(true);
  }
  function los(e) {
    if (!G) return;
    if (e.art === 'konfetti') konfetti(e.x, e.y, boden(e.x, e.y) + 1.5);
    else if (e.art === 'ballon') ballon(e.x, e.y, boden(e.x, e.y) + 1.7, e.nr || 0);
  }
  function takt(dt, dunkel) {
    if (!G) return;
    t += dt;
    wagen(dt, dunkel);
    zelte(dunkel);
    moment(dt);
    film(dt, dunkel);
    fliegt(dt);
    for (const o of BL) o.rotation.z = Math.sin(t * 0.9 + o.userData.w) * 0.05;
  }
  function weg() {
    for (const w of WA.values()) fort(w);
    if (WA.size && VK() && !window.VERKEHR) VK().tick(false);
    WA.clear();
    momentWeg();
    for (const e of ZE) if (e) for (const m of e.stoff) m.dispose();
    ZE.length = 0;
    if (FI) {
      if (FI.b) {
        FI.b.geometry.dispose();
        FI.b.material.dispose();
        FI.tex.dispose();
      }
      FI = null;
    }
    for (const b of BA) b.o.geometry.dispose();
    for (const g of KGEO) g.dispose();
    KGEO.length = 0;
    KO = [];
    BA = [];
    BL = [];
    if (G) scene.remove(G);
    G = P = F = null;
    S.autos = S.raeder = S.zelte = S.teile = 0;
    S.film = false;
    markDirty(true);
  }
  return { S, WA, auf, takt, los, weg, ballon, konfetti };
})();
window.GGGASZENE = GGGASZENE;
