// ===================== natur-ernte 10: hanging up, preserving, cooking over the fire, eating (GGERNTEKUECHE) =====================
// Falko, 23.12.2026: „… trocknen, einkochen, am Feuer kochen“, and: the starting point is always the garden of today – so the kitchen is the bungalow's.
// Three places:
//   the rack   a wooden frame under the bungalow's porch, dry, airy and in the shade: bunches of herbs hang head down on its rail and pale with the days of
//              the garden's calendar, apple rings on a string, jars with written labels on its shelves. What hangs there is what was hung up.
//   the stove  of the bungalow (garden/bungalow.js: its enamel cooker): sauce, jam and apple sauce simmer there, the jars are filled beside it.
//   the fire   the draft's own fire place (gg/gg_feuer.js): a tripod with the pot, a grate with the pan, potatoes in the embers, bread on a stick. The
//              hands put in what the basket holds, it simmers and steams, then the table beside it is laid – one sits down and eats.
// The recipes and the times are gplan/gp_ernte.js and gp_ernte_daten.js. All things are nets of gg/gg_ernte_bild.js in one material; the wood of rack and
// table is the page's larch. No light of its own. Nothing is there before the first use.
//   GGERNTEKUECHE.klick(akt, data) · .aufhaengen() · .ringe() · .abnehmen() · .koche(id) · .iss() · .zustand() (tests)
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cam, scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { siteUV } from '../core/geo.js';
import { MAT } from '../core/mats.js';
import { PLAY, SFX } from '../game/play.js';
import { CAM3, setView3 } from '../game/player.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { CLOCK } from '../time/clock.js';
import { BLD, worldOf } from '../garden/site_base.js';
import { GPERNTE as E } from '../gplan/gp_ernte.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGBLUETE } from './gg_bluete.js';
import { GGFEUER } from './gg_feuer.js';
import { GGERNTEBILD as B } from './gg_ernte_bild.js';
import { GGERNTE as G } from './gg_ernte.js';
export const GGERNTEKUECHE = (() => {
  const F = B.F,
    S = E.SORTEN,
    { min, max, round, hypot, atan2, sin, cos, PI, floor, abs } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => t * t * (3 - 2 * t),
    esc = G.esc,
    v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const U = {
    regal: null,
    platz: null,
    koch: null,
    tisch: null,
    warte: null,
    n: { gerichte: 0, glaeser: 0, bunde: 0 },
  };
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_ernte_kueche', e);
      return d;
    }
  };
  // boards of larch: [x0, x1, y0, y1, z0, z1, turn about x?] in a thing's own metres (z up) → one mesh
  function holz(L, m = MAT.larch) {
    const gs = L.map(([x0, x1, y0, y1, z0, z1, kipp]) => {
      const w = x1 - x0,
        d = y1 - y0,
        h = z1 - z0,
        g = new THREE.BoxGeometry(w, h, d);
      siteUV(g, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, h >= w && h >= d ? 'z' : w >= d ? 'x' : 'y', [w, d]);
      if (kipp) g.rotateZ(kipp);
      g.translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2);
      return g;
    });
    const g = BufferGeometryUtils.mergeGeometries(gs, false);
    gs.forEach(q => q.dispose());
    const me = new THREE.Mesh(g, m);
    me.castShadow = me.receiveShadow = true;
    me.userData.noMerge = true;
    return me;
  }
  const raeum = g => {
    if (!g) return;
    g.removeFromParent();
    g.traverse(o => {
      if (o.isMesh && o.geometry && !o.userData.fremd) o.geometry.dispose();
    });
  };
  // ================================================ the rack ================================================
  const RW = 1.26,
    RH = 1.86,
    RT = 0.27,
    HAKEN = 11,
    BRETT = [0.44, 0.83];
  // where it stands: under the porch on the east side of the front door, its back to the boundary – or where one put it
  function regalOrt() {
    const p = G.Z.platz,
      q = p && /^frei:(-?\d+):(-?\d+):(\d+)$/.exec(p);
    if (q) {
      const x = q[1] / 100,
        y = q[2] / 100;
      return { x, y, dreh: (q[3] * PI) / 180 };
    }
    const b = BLD.bungalow,
      hx = b.L / 2,
      w = worldOf(b, hx + 0.72, -2.14),
      s = worldOf(b, hx - 0.28, -2.14);
    // its x axis runs from the outside to the house: the front looks to the door
    return { x: w[0], y: w[1], dreh: atan2(s[1] - w[1], s[0] - w[0]) };
  }
  const ETIS = {};
  // the labels: written on paper, one picture for all jars
  function etiketten(L, wo) {
    let ETI = ETIS[wo];
    if (!ETI) {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 512;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      ETI = ETIS[wo] = { c, t, m: plain({ map: t, roughness: 0.92, envMapIntensity: 0.4 }) };
      ETI.m.name = 'ernte-etikett';
    }
    const x = ETI.c.getContext('2d'),
      W = 1024 / 4,
      H = 512 / 6;
    x.fillStyle = '#f3ead4';
    x.fillRect(0, 0, 1024, 512);
    L.forEach((g, i) => {
      const a = (i % 4) * W,
        b = floor(i / 4) * H;
      x.save();
      x.beginPath();
      x.rect(a, b, W, H);
      x.clip();
      x.fillStyle = '#f3ead4';
      x.fillRect(a, b, W, H);
      x.strokeStyle = g.stoff || '#8c6a3a';
      x.lineWidth = 5;
      x.strokeRect(a + 7, b + 6, W - 14, H - 12);
      x.fillStyle = '#3b2c26';
      x.textAlign = 'center';
      let px = 32;
      const f = () => (x.font = `italic 600 ${px}px Georgia, "Times New Roman", serif`);
      f();
      while (px > 15 && x.measureText(g.name).width > W - 36) {
        px--;
        f();
      }
      x.fillText(g.name, a + W / 2, b + H * 0.52);
      x.font = 'italic 400 20px Georgia, serif';
      const d = new Date(g.tag * 864e5);
      x.fillText(d.getUTCDate() + '. ' + (d.getUTCMonth() + 1) + '. ' + d.getUTCFullYear(), a + W / 2, b + H * 0.8);
      x.restore();
    });
    ETI.t.needsUpdate = true;
    return ETI.m;
  }
  // curved patches before the jars' own blank labels: M – where each jar stands
  function schilder(Ms, L, wo) {
    const n = 6,
      pos = [],
      nor = [],
      uv = [],
      idx = [];
    Ms.forEach((M, i) => {
      const u0 = (i % 4) / 4,
        v1 = 1 - floor(i / 4) / 6;
      for (let j = 0; j <= 1; j++)
        for (let k = 0; k <= n; k++) {
          const a = PI / 2 + (k / n - 0.5) * 1.35,
            q = F.pkt(M, [cos(a) * 0.0394, 0.022 + j * 0.036, sin(a) * 0.0394]),
            e = F.pkt(M, [cos(a) * 1.0394, 0.022 + j * 0.036, sin(a) * 1.0394]);
          pos.push(...q);
          nor.push(e[0] - q[0], e[1] - q[1], e[2] - q[2]);
          uv.push(u0 + (1 - k / n) / 4, v1 - (1 - j) / 6);
        }
      const o = i * 2 * (n + 1);
      for (let k = 0; k < n; k++) idx.push(o + k, o + k + n + 1, o + k + 1, o + k + 1, o + k + n + 1, o + k + n + 2);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, etiketten(L, wo));
    m.receiveShadow = true;
    m.castShadow = false;
    m.userData.noMerge = true;
    m.name = 'ernte:schilder';
    return m;
  }
  const hakenX = i => -RW / 2 + 0.13 + (i * (RW - 0.26)) / (HAKEN - 1);
  function regalBau() {
    if (U.regal) return U.regal;
    const g = new THREE.Group();
    g.name = 'ernte-regal';
    g.userData.noMerge = true;
    const L = [],
      p = 0.036;
    for (const x of [-RW / 2, RW / 2 - p]) for (const y of [-RT, -p]) L.push([x, x + p, y, y + p, -0.04, RH]);
    // the sides' rungs, the shelves of three boards each, the top, a rail along the back
    for (const x of [-RW / 2 + 0.007, RW / 2 - p + 0.007])
      for (const z of [0.16, 1.2, RH - 0.09]) L.push([x, x + 0.022, -RT + p, -p, z, z + 0.05]);
    for (const z of BRETT)
      for (let i = 0; i < 3; i++)
        L.push([-RW / 2 + 0.004, RW / 2 - 0.004, -RT + 0.006 + i * 0.0885, -RT + 0.088 + i * 0.0885, z - 0.02, z]);
    for (let i = 0; i < 3; i++)
      L.push([-RW / 2 - 0.05, RW / 2 + 0.05, -RT - 0.03 + i * 0.112, -RT + 0.079 + i * 0.112, RH, RH + 0.02]);
    L.push([-RW / 2 + p, RW / 2 - p, -0.024, -0.004, 1.0, 1.07]);
    // the front edge that keeps the jars from sliding
    for (const z of BRETT) L.push([-RW / 2 + p, RW / 2 - p, -RT - 0.004, -RT + 0.012, z + 0.012, z + 0.036]);
    g.add(holz(L));
    // the rail and its hooks
    const N = F.neu(),
      st = F.lin('#b48a58'),
      ei = F.lin('#3a3735'),
      y = RH - 0.1,
      z = RT / 2;
    F.rohr(
      N,
      F.an(0, 0, 0),
      [
        [-RW / 2 + p, y, z],
        [RW / 2 - p, y, z],
      ],
      0.0105,
      8,
      () => st
    );
    for (let i = 0; i < HAKEN; i++) {
      const x = hakenX(i);
      F.rohr(
        N,
        F.an(x, y, z),
        F.kurve(
          [
            [0, 0.002, -0.013],
            [0, 0.0145, 0],
            [0, 0.004, 0.0135],
            [0, -0.02, 0.004],
            [0, -0.044, -0.004],
            [0, -0.054, 0.005],
            [0, -0.045, 0.013],
          ],
          3
        ),
        0.0015,
        5,
        () => ei
      );
    }
    const h = B.mesh([{ netz: F.fertig(N) }], 'haken');
    g.add(h);
    U.inhalt = B.mesh([], 'regalinhalt');
    g.add(U.inhalt);
    U.regal = g;
    scene.add(g);
    stelleRegal();
    return g;
  }
  function stelleRegal() {
    const o = regalOrt(),
      z = KERN.ground(o.x, o.y);
    U.platz = Object.assign(o, { z });
    U.regal.position.copy(V(o.x, o.y, z));
    U.regal.rotation.y = o.dreh;
    U.regal.updateMatrixWorld(true);
    regalInhalt(true);
  }
  let regSig = '';
  // what hangs and stands there: the bunches as dry as they are today, the jars
  function regalInhalt(gleich) {
    if (!U.regal) return;
    const Z = G.Z,
      t = G.tag(),
      sig = JSON.stringify([Z.trocken, Z.glaeser]) + t;
    if (sig === regSig && !gleich) return;
    regSig = sig;
    const T = [],
      netz = F.neu(),
      bunde = Z.trocken.filter(q => q.s !== 'ring').slice(0, HAKEN),
      ringe = Z.trocken.filter(q => q.s === 'ring').slice(0, 2);
    bunde.forEach((q, i) => {
      const w = E.welk(q.s, t - q.tag),
        x = hakenX(i);
      // head down: the tied end in the hook, turned a little each its own way
      T.push({
        ding: S[q.s].ding,
        o: { k: i % 5, trocken: round(w * 5) / 5 },
        M: F.reihe(F.an(x, RH - 0.165, RT / 2), F.um.y(i * 2.1), F.um.x(PI), F.gross(0.92)),
      });
    });
    // apple rings on a string from post to post
    ringe.forEach((q, j) => {
      const tr = clamp(E.trocken('ring', t - q.tag), 0, 1),
        yy = 1.27 - j * 0.13,
        an = F.schnur(
          netz,
          F.an(0, 0, 0),
          [-RW / 2 + 0.036, yy, RT - 0.05 - j * 0.03],
          [RW / 2 - 0.036, yy, RT - 0.05 - j * 0.03],
          0.07
        );
      for (let i = 0; i < 13; i++) {
        const c = an(0.09 + (i / 12) * 0.82);
        T.push({
          ding: 'apfelring',
          o: { k: i % 4, trocken: round(tr * 4) / 4 },
          M: F.reihe(
            F.an(c[0], c[1] - 0.0125 * (1 - 0.3 * tr), c[2]),
            F.um.y(PI / 2 + 0.5 * sin(i * 3.1)),
            F.um.z(i * 1.3),
            F.gross(1)
          ),
        });
      }
    });
    if (ringe.length) T.push({ netz: F.fertig(netz) });
    const Ms = [],
      Lg = Z.glaeser.filter(q => !q.st).slice(-24);
    // on the right of the lower board: the crock, the twine and the scissors for the bunches – until the jars need the room
    if (Lg.length <= 19)
      T.push(
        { ding: 'steintopf', o: { k: 1 }, M: F.reihe(F.an(0.462, BRETT[0], RT * 0.5), F.um.y(-0.12)) },
        { ding: 'garn', o: { k: 1 }, M: F.reihe(F.an(0.29, BRETT[0], RT * 0.42), F.um.y(0.5)) },
        { ding: 'schere', o: { k: 1 }, M: F.reihe(F.an(0.17, BRETT[0] + 0.001, RT * 0.55), F.um.y(1.2)) }
      );
    Lg.forEach((q, i) => {
      const r = floor(i / 12),
        M = F.reihe(
          F.an(-RW / 2 + 0.09 + (i % 12) * 0.098, BRETT[1 - (r % 2)], RT * 0.62 - (i % 2) * 0.012),
          F.um.y(((i * 37) % 11) * 0.03 - 0.15)
        );
      Ms.push(M);
      T.push({ ding: 'glas', o: { k: i % 4, c: q.c, d: q.d, stoff: q.stoff || undefined }, M });
    });
    B.setze(U.inhalt, T);
    for (const k of ['haut', 'schild'])
      if (U[k]) {
        U[k].removeFromParent();
        U[k].geometry.dispose();
        U[k] = null;
      }
    if (Ms.length) {
      U.haut = B.glaeser(Ms, 'regalglas');
      U.schild = schilder(Ms, Lg, 'regal');
      U.regal.add(U.haut, U.schild);
    }
    markDirty(true);
  }
  // a place in the rack's frame → the world (three)
  const imRegal = (x, y, z) => U.regal.localToWorld(v3(x, y, z));
  // before the rack: where one stands and looks
  function vorRegal(ab = 0.95) {
    const p = U.regal.localToWorld(v3(0, 0, RT + ab)),
      m = U.regal.localToWorld(v3(0, 0, RT / 2));
    return { x: p.x, y: -p.z, yaw: (atan2(m.x - p.x, -(m.z - p.z)) * 180) / PI };
  }
  // ================================================ hands and things, one step after the other ================================================
  const SP = { L: null, i: 0, t: 0, zu: null, v3: false },
    HAND = { R: null, L: null },
    AUF = v3(0, 1, 0),
    _r = v3(1, 0, 0),
    _f = v3(0, 0, -1),
    hp = v3(0, 0, 0);
  function blick() {
    const a = (P.yaw * PI) / 180;
    _f.set(sin(a), 0, -cos(a));
    _r.set(cos(a), 0, sin(a));
  }
  const ruhe = sd =>
    v3()
      .copy(cam.position)
      .addScaledVector(AUF, -0.46)
      .addScaledVector(_r, sd === 'R' ? 0.27 : -0.27)
      .addScaledVector(_f, 0.34);
  function hand(sd, p, pose, daumen) {
    const z = v3()
      .copy(cam.position)
      .addScaledVector(AUF, -0.32)
      .addScaledVector(_r, sd === 'R' ? 0.26 : -0.26)
      .sub(p)
      .normalize();
    HAND[sd] = {
      p: p.clone(),
      z,
      y: daumen
        ? daumen.clone()
        : v3()
            .copy(AUF)
            .addScaledVector(_r, sd === 'R' ? -0.35 : 0.35),
      pose,
    };
  }
  function spiele(L, zu) {
    SP.L = L;
    SP.i = SP.t = 0;
    SP.zu = zu;
  }
  function spielTick(dt) {
    const s = SP.L[SP.i];
    if (!s) return spielEnde();
    blick();
    HAND.R = HAND.L = null;
    if (!SP.t && s.an) safe(s.an);
    SP.t += dt;
    const k = min(1, SP.t / s.d);
    if (s.lauf) safe(() => s.lauf(k, dt));
    if (window.GGERNTEHAND) {
      if (HAND.R || HAND.L) GGERNTEHAND.zeig(HAND, dt);
      else GGERNTEHAND.aus();
    }
    if (k >= 1 || (s.bis && SP.t > 0.4 && safe(s.bis, false))) {
      if (s.aus) safe(s.aus);
      SP.i++;
      SP.t = 0;
    }
    markDirty();
  }
  function spielEnde() {
    const z = SP.zu;
    // (a play left early: what its steps still had to do is done)
    if (SP.L) for (let i = SP.i; i < SP.L.length; i++) if (SP.L[i].aus && (i > SP.i || SP.t)) safe(SP.L[i].aus);
    SP.L = null;
    SP.zu = null;
    if (window.GGERNTEHAND) GGERNTEHAND.aus();
    if (z) safe(z);
  }
  // the hand takes a thing at `von` and puts it down at `nach`; da: it has arrived
  function trag(q) {
    let m = null,
      los = false;
    const weg = () => {
      if (m) {
        m.removeFromParent();
        m.geometry.dispose();
        m = null;
      }
    };
    return {
      d: q.d || 1.05,
      lauf(k) {
        const von = typeof q.von === 'function' ? q.von() : q.von,
          nach = typeof q.nach === 'function' ? q.nach() : q.nach,
          R0 = ruhe('R');
        let pose = 'relax';
        if (k < 0.3) hp.lerpVectors(R0, von, glatt(k / 0.3));
        else if (k < 0.86) {
          if (!m && !los) {
            m = B.mesh(q.teile || [{ ding: q.ding, o: q.o || {}, M: q.M }], 'hand');
            scene.add(m);
            if (q.nimm) q.nimm();
          }
          const e = glatt(clamp((k - 0.38) / 0.44, 0, 1));
          hp.lerpVectors(von, nach, e);
          hp.y += sin(e * PI) * (q.bogen ?? 0.12);
          pose = 'grip';
          if (m) m.position.copy(hp).y -= q.tief || 0;
          if (m && q.dreh !== undefined) m.rotation.y = q.dreh;
        } else {
          if (!los) {
            los = true;
            weg();
            if (q.da) q.da();
          }
          hp.lerpVectors(nach, R0, glatt((k - 0.86) / 0.14));
        }
        hand('R', hp, pose);
      },
      aus() {
        weg();
        if (!los) {
          los = true;
          if (q.da) q.da();
        }
      },
    };
  }
  // a fixed place for the eyes while the hands work
  function platz(x, y, eye, yaw, pitch, back) {
    if (CAM3.on) {
      SP.v3 = true;
      setView3(false, true);
    }
    if (PLAY.seat) PLAY.stand(true);
    PLAY.sit({
      x,
      y,
      eye,
      yaw,
      pitch,
      kind: 'kocht',
      ...(back ? { back } : {}),
      lock: true,
      lockMsg: '',
      leaveLabel: '',
      primary: () => {},
      primaryLabel: () => '',
      onLeave: () => SP.L && spielEnde(),
    });
  }
  function auf() {
    if (PLAY.seat && (PLAY.seat.kind === 'kocht' || PLAY.seat.kind === 'isst')) PLAY.stand(true);
    if (SP.v3) {
      SP.v3 = false;
      setView3(true, true);
    }
  }
  // goes somewhere (flies there from the plan or the Vogelblick), then does it
  function hinUnd(x, y, yaw, dann) {
    const da = () => {
      P.x = x;
      P.y = y;
      P.yaw = yaw;
      markDirty(true);
      dann();
    };
    if (P.mode === 'walk') return da();
    const R = window.GG && window.GG.on ? window.GG : null;
    if (R && R.ansicht) R.ansicht('fuss', { x, y, yaw, fokus: null });
    else if (window.GGANSICHT) GGANSICHT.geh('fuss', { x, y, yaw, fokus: null });
    U.warte = { t: 6, ob: () => P.mode === 'walk' && !(window.GGANSICHT && GGANSICHT.fliegt), dann: da };
  }
  // ================================================ hanging up ================================================
  const bundeImKorb = () => G.Z.korb.filter(q => S[q.s] && S[q.s].bund && E.DATEN.TROCKNEN[q.s]);
  const frei = () => HAKEN - G.Z.trocken.filter(q => q.s !== 'ring').length;
  function aufhaengen(sofort) {
    const Z = G.Z,
      L = [];
    for (const q of bundeImKorb()) for (let i = 0; i < q.n; i++) L.push(q.s);
    const n = min(L.length, frei());
    if (!L.length) {
      toast('Im Korb sind keine Kräuter zum Trocknen.', 2600);
      return 0;
    }
    if (!n) {
      toast('Alle Haken sind voll. Erst Trockenes abnehmen.', 2800);
      return 0;
    }
    regalBau();
    const haeng = s => {
      E.korb.weg(Z.korb, s, S[s].g / 1000);
      Z.trocken.push({ s, tag: G.tag() });
      U.n.bunde++;
      G.fuelle();
      regalInhalt();
    };
    const ende = () => {
      auf();
      G.speichere();
      G.neu();
      const f = L.slice(0, n).find(s => E.DATEN.LIEBER_FRISCH.includes(s));
      PLAY.think(
        f
          ? `${S[f].n} verliert beim Trocknen viel – frisch schmeckt sie besser.`
          : 'Kopfüber, luftig und im Schatten. In etwa einer Woche rascheln sie.',
        5200
      );
    };
    if (sofort) {
      for (const s of L.slice(0, n)) haeng(s);
      ende();
      return n;
    }
    const o = vorRegal(0.62);
    hinUnd(o.x, o.y, o.yaw, () => {
      const z = KERN.ground(o.x, o.y);
      platz(o.x, o.y, z + 1.6, o.yaw, -6);
      const kz = U.regal.localToWorld(v3(-0.42, 0, RT + 0.42));
      if (G.an) G.zeige(false);
      G.korbDa().visible = true;
      const erst = Z.trocken.filter(q => q.s !== 'ring').length,
        A = L.slice(0, min(n, 6)),
        rest = L.slice(A.length, n);
      spiele(
        [
          { d: 0.35, an: () => stelleKorb(kz) },
          ...A.map((s, i) =>
            trag({
              ding: S[s].ding,
              o: { k: (erst + i) % 5 },
              M: F.reihe(F.um.x(PI), F.gross(0.92)),
              von: () => v3(kz.x, kz.y + 0.3, kz.z),
              nach: () => imRegal(hakenX(erst + i), RH - 0.165, RT / 2),
              d: 1.15,
              bogen: 0.05,
              nimm: () => G.ton('laub'),
              da: () => {
                haeng(s);
                if (SFX.pick) SFX.pick();
              },
            })
          ),
          { d: 0.3, aus: () => rest.forEach(haeng) },
        ],
        ende
      );
    });
    return n;
  }
  function stelleKorb(p) {
    G.korbAn('boden', p.x, -p.z, KERN.ground(p.x, -p.z));
  }
  // an apple rings' string: half a kilo of apples
  function ringe() {
    const Z = G.Z;
    if (E.korb.hat(Z.korb, 'apfel') < 0.45 || Z.trocken.filter(q => q.s === 'ring').length >= 2) {
      toast(
        E.korb.hat(Z.korb, 'apfel') < 0.45
          ? 'Für eine Schnur braucht es ein halbes Kilo Äpfel.'
          : 'Zwei Schnüre hängen schon.',
        2600
      );
      return false;
    }
    regalBau();
    E.korb.weg(Z.korb, 'apfel', 0.5);
    Z.trocken.push({ s: 'ring', tag: G.tag() });
    G.fuelle();
    regalInhalt();
    G.speichere();
    G.neu();
    if (P.mode === 'walk') zumRegal();
    PLAY.think('Kernhaus ausstechen, fingerdick schneiden, auffädeln. Die Ringe dürfen sich nicht berühren.', 5200);
    return true;
  }
  // what rustles goes into jars
  function abnehmen() {
    const Z = G.Z,
      t = G.tag(),
      fertig = Z.trocken.filter(q => E.trocken(q.s, t - q.tag) >= 1);
    if (!fertig.length) {
      toast('Noch nichts ist ganz trocken.', 2400);
      return 0;
    }
    const je = new Map();
    for (const q of fertig) je.set(q.s, (je.get(q.s) || 0) + 1);
    Z.trocken = Z.trocken.filter(q => !fertig.includes(q));
    const C = {
      thymian: '#7c7a54',
      salbei: '#8f9678',
      rosmarin: '#6f7452',
      minze: '#5f7348',
      lavendel: '#7b6a92',
      liebstoeckel: '#6d7f45',
      ringelblume: '#c98a2e',
      ring: '#c9a062',
    };
    for (const [s, n] of je)
      for (let i = 0; i < max(1, round(n / 3)); i++) {
        const c = C[s] || '#7d8a58';
        Z.glaeser.push({
          name: s === 'ring' ? 'Apfelringe' : S[s].n + (S[s].n.length < 11 ? ', getrocknet' : ''),
          c,
          d: c,
          stoff: null,
          tag: t,
          st: false,
        });
        U.n.glaeser++;
      }
    while (Z.glaeser.length > 48) Z.glaeser.shift();
    if (SFX.brush) SFX.brush();
    regalBau();
    regalInhalt();
    G.speichere();
    G.neu();
    PLAY.think('Blätter abstreifen, ins Glas, dunkel stellen. Zerreiben erst beim Kochen.', 5000);
    return fertig.length;
  }
  function zumRegal() {
    regalBau();
    const o = vorRegal(1.05);
    if (G.an) G.zeige(false);
    hinUnd(o.x, o.y, o.yaw, () => {
      P.pitch = -14;
      markDirty(true);
    });
  }
  function regalHierher() {
    if (P.mode !== 'walk') return;
    const a = (P.yaw * PI) / 180,
      x = P.x + sin(a) * 1.35,
      y = P.y + cos(a) * 1.35;
    // its front looks at me
    G.Z.platz = `frei:${round(x * 100)}:${round(y * 100)}:${((round(-P.yaw) % 360) + 360) % 360}`;
    regalBau();
    stelleRegal();
    G.speichere();
    G.neu();
  }
  const vorGriff = () => (window.GGGRIFF && GGGRIFF.an && !(GGGRIFF.armiert && GGGRIFF.armiert()) ? 3 : 0);
  KERN.act({
    id: 'ggernte:regal',
    r: 1.6,
    gest3: null,
    get prio() {
      return 0.2 + vorGriff();
    },
    label: () => {
      if (!U.regal || SP.L || PLAY.seat) return null;
      if (bundeImKorb().length && frei() > 0) return 'Kräuter aufhängen';
      const t = G.tag();
      if (G.Z.trocken.some(q => E.trocken(q.s, t - q.tag) >= 1)) return 'Trockenes in Gläser füllen';
      return G.Z.trocken.length || G.Z.glaeser.length ? 'Ins Regal schauen' : null;
    },
    pos: () => {
      if (!U.regal) return null;
      const p = imRegal(0, 1.1, RT);
      return [p.x, -p.z, p.y];
    },
    run: () => {
      if (bundeImKorb().length && frei() > 0) return void aufhaengen();
      const t = G.tag();
      if (G.Z.trocken.some(q => E.trocken(q.s, t - q.tag) >= 1)) return void abnehmen();
      const q = G.Z.trocken[0];
      PLAY.think(
        q
          ? E.trockenSatz(q.s, t - q.tag)
          : G.Z.glaeser.length +
              (G.Z.glaeser.length === 1 ? ' Glas' : ' Gläser') +
              ' im Regal – das reicht ein Stück in den Winter.',
        4200
      );
    },
  });
  // ================================================ the fire ================================================
  // fire places of the draft: the building's own frame → the site
  function feuer() {
    const L = [];
    for (const l of GB3D.LIVE.values()) {
      if (l.it.typ !== 'feuerstelle') continue;
      const k = [...GGFEUER.Q.values()].find(q => q.id === l.it.id && q.art === 'feuer');
      L.push({
        id: l.it.id,
        l,
        q: k ? k.key : null,
        x: l.it.x,
        y: l.it.y,
        z: l.gz,
        d: hypot(l.it.x - P.x, l.it.y - P.y),
      });
    }
    return L.sort((a, b) => a.d - b.d)[0] || null;
  }
  function feuerSetzen() {
    const p = safe(
      () =>
        GGBLUETE.platzFuer({
          id: 'feuerplatz',
          name: 'Feuerstelle',
          form: 'staude',
          schicht: 'kraut',
          licht: ['sonne', 'halbschatten'],
          boden: { feuchte: ['frisch'], staunaesse: 'nein' },
          hoehe_m: [0.4, 0.5],
          breite_m: [5.8, 6],
          pflanzhoehe_m: 0.2,
          wuchs_jahre: 1,
          abstand_m: 9,
          einzeln: true,
        }),
      null
    );
    if (!p) {
      toast('Kein freier Platz für eine Feuerstelle.', 3000);
      return 0;
    }
    let id = 0;
    const R = window.GG && window.GG.on ? window.GG : null,
      tu = () => (id = GBAU.add('feuerstelle', p.x, p.y, {}));
    if (R && R.verlauf && R.verlauf.gruppe) R.verlauf.gruppe('Feuerstelle', tu);
    else tu();
    if (R) R.waehle(null);
    safe(() => GB3D.sync(GBAU.state.items));
    G.neu();
    return id;
  }
  // ---------------- steam: soft clouds facing the eye ----------------
  const DAMPF = [];
  let DTEX = null;
  function dampfe(p, n = 1, gross = 1) {
    if (!DTEX) {
      const c = document.createElement('canvas'),
        s = 96;
      c.width = c.height = s;
      const x = c.getContext('2d'),
        im = x.createImageData(s, s);
      for (let j = 0; j < s; j++)
        for (let i = 0; i < s; i++) {
          const dx = ((i + 0.5) / s) * 2 - 1,
            dy = ((j + 0.5) / s) * 2 - 1,
            r = hypot(dx, dy) + 0.16 * sin(atan2(dy, dx) * 5 + r0(dx, dy) * 4),
            a = max(0, 1 - r),
            k = (j * s + i) * 4;
          im.data[k] = im.data[k + 1] = im.data[k + 2] = 255;
          im.data[k + 3] = round(255 * a * a * (3 - 2 * a) * 0.8);
        }
      x.putImageData(im, 0, 0);
      DTEX = new THREE.CanvasTexture(c);
      DTEX.colorSpace = THREE.SRGBColorSpace;
    }
    for (let i = 0; i < n; i++) {
      let d = DAMPF.find(q => !q.an);
      if (!d) {
        if (DAMPF.length >= 14) return;
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshBasicMaterial({ map: DTEX, transparent: true, opacity: 0, depthWrite: false })
        );
        m.renderOrder = 5;
        m.userData.noMerge = true;
        m.name = 'ernte:dampf';
        d = { m, an: false };
        DAMPF.push(d);
        scene.add(m);
      }
      d.an = true;
      d.t = 0;
      d.g = gross;
      d.life = 1.7 + Math.random() * 0.8;
      d.p = p.clone().add(v3((Math.random() - 0.5) * 0.12 * gross, 0, (Math.random() - 0.5) * 0.12 * gross));
      d.w = Math.random() * 6;
      d.m.visible = true;
    }
  }
  const r0 = (x, y) => Math.sqrt(x * x + y * y);
  function dampfTick(dt) {
    let any = false;
    for (const d of DAMPF) {
      if (!d.an) continue;
      any = true;
      d.t += dt;
      const u = d.t / d.life;
      if (u >= 1) {
        d.an = false;
        d.m.visible = false;
        continue;
      }
      d.p.y += dt * 0.3;
      d.p.x += dt * 0.03 * sin(d.w + d.t * 2);
      d.m.position.copy(d.p);
      d.m.quaternion.copy(cam.quaternion);
      d.m.rotateZ(d.w + d.t * 0.2);
      d.m.scale.setScalar(d.g * (0.13 + 0.3 * u));
      d.m.material.opacity = 0.34 * sin(PI * min(1, u * 1.15));
    }
    if (any) markDirty();
    return any;
  }
  // ---------------- the kitchen over the fire ----------------
  const HOOK = 0.85;
  function kochstelle(f, r, g) {
    raeum(U.koch && U.koch.g);
    const grp = new THREE.Group();
    grp.name = 'ernte-kochstelle';
    grp.userData.noMerge = true;
    grp.position.copy(V(f.x, f.y, f.z));
    grp.rotation.y = 0.7;
    const T = [],
      art = g.art === 'glas' || g.art === 'tee' ? 'topf' : g.art;
    if (art === 'topf' || art === 'pfanne') T.push({ ding: 'dreibein', o: { kette: HOOK } });
    if (art === 'pfanne') T.push({ ding: 'rost', o: { auf: 0.3 }, M: F.an(0, HOOK - 0.31, 0) });
    if (art === 'glut')
      for (let i = 0; i < 5; i++) {
        const a = 0.6 + i * 0.42;
        T.push({
          ding: 'glutkartoffel',
          o: { k: i },
          M: F.reihe(F.an(cos(a) * 0.4, 0.05, sin(a) * 0.4), F.um.y(i), F.um.x(0.4)),
        });
      }
    const fest = B.mesh(T, 'kochstelle');
    if (T.length) grp.add(fest);
    const topf = B.mesh([], 'topf');
    grp.add(topf);
    scene.add(grp);
    grp.updateMatrixWorld(true);
    U.koch = { g: grp, fest, topf, f, r, gericht: g, art, voll: 0, stand: '' };
    topfZeig(0);
    markDirty(true);
    return U.koch;
  }
  // the pot as full as it is, the pan as brown
  function topfZeig(voll, braun = 0) {
    const K = U.koch;
    if (!K) return;
    const s = round(voll * 5) + ':' + round(braun * 5);
    if (s === K.stand) return;
    K.stand = s;
    K.voll = voll;
    const g = K.gericht;
    if (K.art === 'topf') {
      const o = voll > 0.05 ? { c: g.c, d: g.d, stuecke: g.stuecke, voll: 0.035 + 0.08 * voll } : {};
      B.setze(K.topf, [{ ding: 'topf', o, M: F.an(0, K.herd ? 0 : HOOK - 0.283, 0) }]);
    } else if (K.art === 'pfanne') {
      const L = (g.inhalt || []).map(([c, n, q]) => [c, round(n * voll), q]);
      B.setze(K.topf, [
        {
          ding: 'pfanne',
          o: { inhalt: voll > 0.05 ? L : [], braun: round(braun * 4) / 4 },
          M: F.reihe(F.an(0, HOOK - 0.303, 0), F.um.y(2.2)),
        },
      ]);
    }
  }
  const ueberTopf = y => U.koch.g.localToWorld(v3(0, y, 0));
  // where one sits at the fire: on one of its stumps
  function sitzplatz(f) {
    const N = (f.l.B.innen && f.l.B.innen.nutzen) || [],
      L = N.filter(n => n.art === 'sitzen' || /setzen/.test(n.label || '')),
      R = 1.2;
    const n = L[0] ? [L[0].x, L[0].y] : [cos(PI * 0.575) * R, sin(PI * 0.575) * R],
      [x, y] = GB3D.toSite(f.l.r, n[0], n[1]);
    return { x, y };
  }
  // ---------------- the table ----------------
  const TH = 0.72;
  function tischOrt(f, s) {
    const a0 = atan2(s.y - f.y, s.x - f.x);
    let best = null;
    for (const da of [1.25, -1.25, 1.9, -1.9, 0.75, -0.75, 2.6]) {
      const a = a0 + da,
        x = f.x + cos(a) * 2.75,
        y = f.y + sin(a) * 2.75,
        q = window.GGANSICHT ? safe(() => GGANSICHT.platz(x, y), null) : null,
        ab = q ? hypot((q.x ?? q[0]) - x, (q.y ?? q[1]) - y) : 0;
      if (!best || ab < best.ab - 0.05) best = { x, y, a, ab };
      if (ab < 0.05) break;
    }
    return best;
  }
  function tisch(f, s) {
    raeum(U.tisch && U.tisch.g);
    const o = tischOrt(f, s),
      z = KERN.ground(o.x, o.y),
      g = new THREE.Group();
    g.name = 'ernte-tisch';
    g.userData.noMerge = true;
    g.position.copy(V(o.x, o.y, z));
    // its long side across the way to the fire: from my stump I look over the table into the flames
    g.rotation.y = o.a + PI / 2;
    const L = [];
    for (let i = 0; i < 5; i++) L.push([-0.6, 0.6, -0.31 + i * 0.125, -0.19 + i * 0.125, TH - 0.026, TH]);
    for (const x of [-0.46, 0.46]) {
      for (const y of [-0.25, 0.205]) L.push([x - 0.0225, x + 0.0225, y, y + 0.045, -0.05, TH - 0.026]);
      L.push([x - 0.016, x + 0.016, -0.28, 0.28, TH - 0.09, TH - 0.026]);
      L.push([x - 0.016, x + 0.016, -0.21, 0.21, 0.16, 0.21]);
    }
    L.push([-0.46, 0.46, -0.014, 0.014, 0.165, 0.205]);
    g.add(holz(L));
    const T = [
      { ding: 'klotz', o: { k: 1 }, M: F.an(-0.08, 0, 0.72) },
      { ding: 'klotz', o: { k: 2, h: 0.41 }, M: F.an(0.14, 0, -0.74) },
      { ding: 'laeufer', o: { l: 1.06, b: 0.28 }, M: F.an(0, TH, 0) },
      { ding: 'brotkorb', o: { k: 2 }, M: F.reihe(F.an(0.33, TH + 0.002, 0.02), F.um.y(0.7)) },
      // a jar of flowers and a candle
      { ding: 'bund-ringelblume', o: { k: 1 }, M: F.reihe(F.an(-0.36, TH + 0.066, -0.05), F.um.y(1), F.gross(0.72)) },
      { ding: 'kerze', o: { k: 1 }, M: F.an(-0.16, TH + 0.002, -0.1) },
    ];
    const deko = B.mesh(T, 'tisch'),
      glas = B.glaeser(
        [F.an(-0.36, TH + 0.002, -0.05), F.reihe(F.an(-0.16, TH + 0.001, -0.1), F.gross(0.92))],
        'tischglas'
      ),
      speise = B.mesh([], 'speise');
    g.add(deko, glas, speise, flamme());
    scene.add(g);
    g.updateMatrixWorld(true);
    U.tisch = { g, speise, f, o, essen: null, rest: 1, zeit: 0 };
    markDirty(true);
    return U.tisch;
  }
  // the candle's flame: a glowing drop of the common kind
  let FM = null;
  function flamme() {
    if (!FM) {
      const L = [
        [0, 0],
        [0.0026, 0.003],
        [0.0034, 0.007],
        [0.0022, 0.014],
        [0, 0.021],
      ].map(q => new THREE.Vector2(...q));
      FM = {
        g: new THREE.LatheGeometry(L, 8),
        m: plain({ color: 0x1a0802, emissive: 0xffb347, emissiveIntensity: 1.9, roughness: 1 }),
      };
    }
    const m = new THREE.Mesh(FM.g, FM.m);
    m.position.set(-0.16, TH + 0.06, -0.1);
    m.userData.noMerge = m.userData.fremd = true;
    return m;
  }
  // what stands on it: a dish for two, or the jars just filled. rest: how much is left on my own plate
  function decke(rest = 1) {
    const T = U.tisch,
      g = T && T.essen;
    if (!g) return;
    const L = [],
      y = TH + 0.0025,
      an = (x, z, dreh = 0, h = 0) => F.reihe(F.an(x, y + h, z), F.um.y(dreh));
    if (g.glaeser) {
      const Ms = [];
      for (let i = 0; i < g.glaeser; i++) {
        const M = an(-0.06 + (i % 4) * 0.095, 0.12 - floor(i / 4) * 0.09, 0.1 * sin(i * 2));
        Ms.push(M);
        L.push({ ding: 'glas', o: { k: i % 4, c: g.c, d: g.d, stoff: g.stoff || undefined, deckel: g.deckel }, M });
      }
      if (!T.haut) {
        T.haut = B.glaeser(Ms, 'neueglaeser');
        T.g.add(T.haut);
        T.schild = schilder(
          Ms,
          Ms.map(() => ({ name: g.name, tag: G.tag(), stoff: g.stoff })),
          'tisch'
        );
        T.g.add(T.schild);
      }
    } else {
      const zwei = [
        [0.0, 0.17, rest, 0],
        [0.06, -0.19, 1, PI],
      ];
      zwei.forEach(([x, z, r, d], i) => {
        const teller = { ding: 'teller', o: { k: i }, M: an(x, z, d) };
        if (g.art === 'tee') {
          if (i || !T.hand)
            L.push({ ding: 'becher', o: { k: i, c: g.tee, leer: r <= 0.05 }, M: an(x - (d ? -0.1 : 0.1), z, d + 0.5) });
          return;
        }
        if (g.art === 'topf') {
          L.push(teller, {
            ding: 'schuessel',
            o: {
              k: i,
              c: r > 0.03 ? g.c : undefined,
              d: g.d,
              stuecke: g.stuecke,
              kraut: true,
              leer: round((1 - r) * 4) / 4,
            },
            M: an(x, z, d, 0.012),
          });
        } else {
          L.push(teller);
          if (r > 0.03) {
            if (g.art === 'pfanne')
              L.push({ ding: 'portion', o: { k: i, inhalt: g.inhalt, rest: round(r * 4) / 4 }, M: an(x, z, d) });
            if (g.art === 'glut') {
              L.push({ ding: 'glutkartoffel', o: { k: i }, M: an(x - 0.035, z, d + 1, 0.011) });
              if (r > 0.5) L.push({ ding: 'glutkartoffel', o: { k: i + 2 }, M: an(x + 0.03, z + 0.03, d + 2, 0.011) });
              if (r > 0.3) L.push({ ding: 'quark', o: { k: i }, M: an(x + 0.02, z - 0.045, d, 0.0115) });
            }
            if (g.art === 'stock')
              L.push({ ding: 'portion', o: { k: i, inhalt: [['#c98f4c', 7, 0.026]], rest: r }, M: an(x, z, d) });
          }
        }
        L.push(
          { ding: 'loeffel', o: { k: i }, M: an(x + (d ? -0.16 : 0.16), z, d) },
          {
            ding: 'becher',
            o: { k: i, c: g.tee || '#c9b26a' },
            M: an(x + (d ? 0.17 : -0.17), z + (d ? 0.05 : -0.05), d + 0.6),
          }
        );
      });
      if (g.art === 'pfanne') L.push({ ding: 'brett', o: {}, M: an(0.02, -0.01, 0) });
      if (g.art === 'tee')
        L.push(
          { ding: 'kanne', o: { k: 1 }, M: an(0.1, -0.02, 0.8) },
          { ding: S[g.kraut].ding, o: { k: 2 }, M: F.reihe(an(-0.02, 0.06, 0.4, 0.03), F.um.z(PI / 2), F.gross(0.7)) }
        );
    }
    B.setze(T.speise, L);
    markDirty(true);
  }
  // ---------------- the stove of the bungalow: its own frame (garden/bungalow.js), x to the front gable, y to the west ----------------
  const HERD = {
    ich: [1.48, 0.99],
    platte: [2.21, 1.0],
    glas: [1.87, 1.21],
    korb: [1.975, 1.57],
    boden: 0.14,
    topf: 1.057,
    brett: 1.041,
  };
  // the kitchen of natur-haus1 has a real bowl in the sink, a tap and a pot of its own on that plate: then mine stands in front of it on the enamel
  const kueche1 = () =>
    !!(window.HAUS1 && window.HAUS1.LISTE && window.HAUS1.LISTE.some(q => q.haus === 'bungalow' && q.key === 'spuele'));
  const platteOrt = () => (kueche1() ? imHaus(1.955, 1.01, HERD.brett + 0.001) : imHaus(...HERD.platte, HERD.topf));
  // the basket stands on a board across the sink
  const BRETT0 = [0.335, 0.46, 0.018];
  function spuelbrett() {
    const [l, w, h] = BRETT0,
      m = holz([[-l / 2, l / 2, -w / 2, w / 2, 0, h]]);
    m.position.copy(imHaus(1.9675, 1.58, HERD.brett + (kueche1() ? 0.005 : 0.001)));
    m.rotation.y = PI / 2 - (BLD.bungalow.az * PI) / 180;
    m.name = 'ernte:spuelbrett';
    return m;
  }
  const korbHoch = () => HERD.brett + (kueche1() ? 0.005 : 0.001) + BRETT0[2];
  // where the jars stand, in the frame of their group: four behind each other, the next four beside them
  const glasOrt = i => [i < 4 ? 0 : -0.1, -(i % 4) * 0.095];
  const imHaus = (x, y, z) => V(...worldOf(BLD.bungalow, x, y), z);
  const hausDa = () => {
    const b = window.BUILD && window.BUILD.bungalow;
    return !!b && !b.weg && b.root.visible;
  };
  // the jars beside the cooker, one behind the other, their labels to the cook; voll: how many are filled
  function herdGlaeser(g, voll) {
    let T = U.tisch;
    if (!T || !T.herd) {
      raeum(T && T.g);
      const grp = new THREE.Group(),
        b = BLD.bungalow,
        a = (b.az * PI) / 180,
        p = imHaus(...HERD.glas, HERD.brett);
      grp.name = 'ernte-glaeser';
      grp.userData.noMerge = true;
      grp.position.copy(p);
      // its +z looks back into the room
      grp.rotation.y = atan2(-sin(a), cos(a));
      const speise = B.mesh([], 'speise');
      grp.add(speise);
      scene.add(grp);
      T = U.tisch = { g: grp, speise, herd: true, f: null, o: { x: p.x, y: -p.z }, essen: null, rest: 1 };
    }
    const Ms = [],
      L = [];
    for (let i = 0; i < g.glaeser; i++) {
      const [gx, gz] = glasOrt(i),
        M = F.reihe(F.an(gx + 0.006 * sin(i * 5), 0, gz), F.um.y(0.16 * sin(i * 2.3)));
      Ms.push(M);
      if (i < voll)
        L.push({ ding: 'glas', o: { k: i % 4, c: g.c, d: g.d, stoff: g.stoff || undefined, deckel: g.deckel }, M });
    }
    if (!T.haut) {
      T.haut = B.glaeser(Ms, 'neueglaeser');
      T.g.add(T.haut);
    }
    if (voll >= g.glaeser && !T.schild) {
      T.schild = schilder(
        Ms,
        Ms.map(() => ({ name: g.name, tag: G.tag(), stoff: g.stoff })),
        'tisch'
      );
      T.g.add(T.schild);
    }
    B.setze(T.speise, L);
    markDirty(true);
  }
  let LO = null;
  // the wooden spoon in the pot: its bowl at p, the hand holds its upper end; null: put away
  function ruehre(p) {
    if (!p) {
      if (LO) {
        LO.removeFromParent();
        LO.geometry.dispose();
        LO = null;
      }
      return;
    }
    if (!LO) {
      LO = B.mesh([{ ding: 'kochloeffel', o: {} }], 'kochloeffel');
      LO.matrixAutoUpdate = false;
      scene.add(LO);
    }
    const d = v3(0, 0.86, 0).addScaledVector(_f, -0.34).addScaledVector(_r, 0.3).normalize(),
      M = F.entlang([p.x, p.y, p.z], [d.x, d.y, d.z]);
    LO.matrix.set(M[0], M[1], M[2], M[9], M[3], M[4], M[5], M[10], M[6], M[7], M[8], M[11], 0, 0, 0, 1);
    LO.matrixWorldNeedsUpdate = true;
    hp.copy(p).addScaledVector(d, 0.25);
    hand('R', hp, 'grip');
  }
  function amHerd(q, g, sofort) {
    const b = BLD.bungalow,
      [x, y] = worldOf(b, ...HERD.ich),
      platte = platteOrt();
    raeum(U.koch && U.koch.g);
    raeum(U.tisch && U.tisch.g);
    U.tisch = null;
    const auftun = () => {
      const grp = new THREE.Group(),
        topf = B.mesh([], 'topf');
      grp.name = 'ernte-herd';
      grp.userData.noMerge = true;
      grp.position.copy(platte);
      grp.rotation.y = 0.5 - (b.az * PI) / 180;
      grp.add(topf);
      scene.add(grp);
      grp.updateMatrixWorld(true);
      const br = spuelbrett();
      scene.add(br);
      br.updateMatrixWorld(true);
      grp.attach(br);
      U.koch = {
        g: grp,
        topf,
        f: { x: platte.x, y: -platte.z, z: 0, id: null, q: null },
        r: q.r,
        gericht: g,
        art: 'topf',
        herd: true,
        voll: 0,
        stand: '',
      };
      topfZeig(0);
      return U.koch;
    };
    const ende = () => {
      auf();
      U.n.gerichte++;
      G.korbWeg();
      herdGlaeser(g, g.glaeser);
      U.tisch.essen = g;
      insVorrat(g);
      topfZeig(0.12);
      PLAY.think(g.wort, 5200);
      G.speichere();
      G.neu();
      KERN.emit('ernte:gekocht', { id: g.id, name: g.name, glaeser: g.glaeser });
      markDirty(true);
    };
    if (sofort) {
      auftun();
      ende();
      return g;
    }
    hinUnd(x, y, b.az, () => {
      auftun();
      if (G.an) G.zeige(false);
      const [bx, by] = worldOf(b, HERD.ich[0] - 0.3, HERD.ich[1]);
      platz(x, y, HERD.boden + 1.6, b.az, -33, [bx, by, HERD.boden]);
      blick();
      const kp = imHaus(...HERD.korb, korbHoch()),
        nimmt = g.nimmt.slice(0, 4),
        ueber = h => v3(platte.x, platte.y + h, platte.z),
        ort = [platte.x, -platte.z],
        L = [
          {
            d: 0.6,
            an: () => {
              G.korbAn('boden', kp.x, -kp.z, korbHoch());
              G.fuelle();
              if (SFX.click) SFX.click();
              PLAY.think(g.schritte[0], 3000);
            },
          },
        ];
      nimmt.forEach(([k], i) =>
        L.push(
          trag({
            ding: S[k].ding,
            o: { k: i },
            von: () => v3(kp.x, kp.y + 0.26, kp.z),
            nach: () => ueber(0.19),
            da: () => {
              topfZeig((i + 1) / nimmt.length);
              GGFEUER.klang('wasser', ort, 0.3);
              dampfe(ueber(0.2), 1);
            },
          })
        )
      );
      const dauer = clamp(q.r.min * 0.22, 5.5, 9);
      let naechst = 0,
        satz = 0;
      L.push({
        d: dauer,
        lauf(k, dt) {
          naechst -= dt;
          if (naechst <= 0) {
            naechst = 0.26;
            dampfe(ueber(0.2), 1, 1.05);
            if (Math.random() < 0.2) GGFEUER.klang('zischen', ort, 0.5);
          }
          if (!satz && k > 0.15) PLAY.think(g.schritte[++satz], 3400);
          const w = k * dauer * 3.1,
            c = ueber(0.075);
          ruehre(v3(c.x + cos(w) * 0.055, c.y, c.z + sin(w) * 0.055));
        },
        aus() {
          ruehre(null);
          CLOCK.t += q.r.min;
          if (CLOCK.ui) CLOCK.ui();
          PLAY.think(g.schritte[2], 3400);
          herdGlaeser(g, 0);
        },
      });
      // ladle after ladle into the jars, hot and brim-full
      for (let i = 0; i < g.glaeser; i++)
        L.push({
          d: 0.95,
          lauf(k) {
            const a = ueber(0.17),
              z = U.tisch.g.localToWorld(v3(glasOrt(i)[0], 0.17, glasOrt(i)[1]));
            if (k < 0.55) hp.lerpVectors(a, z, glatt(k / 0.55));
            else hp.copy(z);
            hp.y += 0.05 * sin(min(1, k / 0.55) * PI);
            hand('R', hp, 'grip');
          },
          aus() {
            herdGlaeser(g, i + 1);
            topfZeig(1 - (0.85 * (i + 1)) / g.glaeser);
            GGFEUER.klang('wasser', ort, 0.35);
            dampfe(U.tisch.g.localToWorld(v3(glasOrt(i)[0], 0.12, glasOrt(i)[1])), 1, 0.5);
          },
        });
      L.push({ d: 0.3 });
      spiele(L, ende);
    });
    return g;
  }
  // jars just filled belong to the stores; until they are carried off they stand where they were filled
  function insVorrat(g) {
    const Z = G.Z;
    for (let i = 0; i < g.glaeser; i++)
      Z.glaeser.push({ name: g.name, c: g.c, d: g.d, stoff: g.stoff || null, tag: G.tag(), st: true });
    while (Z.glaeser.length > 48) Z.glaeser.shift();
    U.n.glaeser += g.glaeser;
    toast(
      g.glaeser +
        (g.glaeser === 1 ? ' Glas ' : ' Gläser ') +
        g.name +
        '. Sie kühlen noch ab, dann kommen sie ins Regal.',
      4200
    );
  }
  // ---------------- cooking ----------------
  // a tea is a recipe of its own: water in the pot, a handful of herbs, poured into the can
  function teeRezept(s) {
    const t = E.tees(G.Z.korb, G.Z, G.tag()).find(q => q.s === s);
    if (!t) return null;
    if (t.frisch) E.korb.weg(G.Z.korb, s, (S[s].g / 1000) * 0.5);
    const g = {
      id: 'tee-' + s,
      art: 'tee',
      name: t.name,
      min: t.min,
      c: '#cfdcd8',
      d: '#b9cac6',
      tee: t.c,
      kraut: s,
      wort: t.wort,
      schritte: [
        'Wasser aufkochen.',
        t.frisch ? 'Eine Handvoll frisches Kraut hinein.' : 'Einen Löffel getrocknetes Kraut je Tasse.',
        `${t.min} Minuten zugedeckt ziehen lassen.`,
      ],
      nimmt: [[s, 0]],
    };
    return { r: { id: g.id, min: t.min, art: 'topf' }, geht: true, nimmt: g.nimmt, g };
  }
  const kann = id => E.rezepte(G.Z.korb).find(q => q.r.id === id);
  function koche(id, o = {}) {
    if (SP.L || G.U.lauf) return false;
    const q = o.tee ? teeRezept(o.tee) : kann(id);
    if (!q) return false;
    if (!q.geht) {
      toast(E.fehltSatz(q), 3200);
      return false;
    }
    if (U.tisch && U.tisch.essen && U.tisch.essen.glaeser) insRegal();
    // preserving is work for the kitchen
    if (q.r.art === 'glas' && hausDa()) {
      const g0 = E.kochen(q, G.Z.korb);
      G.speichere();
      return amHerd(q, g0, o.sofort);
    }
    let f = feuer();
    if (!f) {
      const nr = feuerSetzen();
      if (!nr) return false;
      f = feuer();
      if (!f) return false;
      toast('Eine Feuerstelle steht jetzt im Garten.', 2600);
    }
    const s = sitzplatz(f),
      yaw = (atan2(f.x - s.x, f.y - s.y) * 180) / PI,
      g = o.tee ? q.g : E.kochen(q, G.Z.korb),
      nimmt = g.nimmt.slice(0, 4);
    G.speichere();
    if (o.sofort) {
      kochstelle(f, q.r, g);
      topfZeig(1, 1);
      fertigGekocht(f, s, g);
      return g;
    }
    hinUnd(s.x, s.y, yaw, () => {
      const K = kochstelle(f, q.r, g),
        z = KERN.ground(s.x, s.y);
      if (G.an) G.zeige(false);
      const l = hypot(s.x - f.x, s.y - f.y) || 1,
        bx = s.x + ((s.x - f.x) / l) * 0.62,
        by = s.y + ((s.y - f.y) / l) * 0.62;
      platz(s.x, s.y, z + 1.27, yaw, -27, [bx, by, KERN.ground(bx, by)]);
      blick();
      // the basket at the left knee
      const a = (yaw * PI) / 180,
        kx = s.x + sin(a) * 0.36 - cos(a) * 0.42,
        ky = s.y + cos(a) * 0.36 + sin(a) * 0.42;
      G.korbDa();
      const kp = () => V(kx, ky, KERN.ground(kx, ky) + 0.27),
        ziel = () =>
          K.art === 'glut'
            ? K.g.localToWorld(v3(0.3, 0.16, 0.3))
            : ueberTopf(HOOK - (K.art === 'pfanne' ? 0.26 : 0.13));
      const L = [
        {
          d: 0.5,
          an: () => {
            G.korbAn('boden', kx, ky, KERN.ground(kx, ky));
            PLAY.think(g.schritte[0], 3000);
          },
        },
      ];
      // light it
      const brennt = () => f.q && GGFEUER.zustand(f.q) && GGFEUER.zustand(f.q).brennt;
      // (its uses are known once the garden has loaded what stands there – a moment after one has come)
      L.push({
        d: 5,
        an: () => G.fuelle(),
        bis: brennt,
        lauf() {
          const w = feuer();
          if (w && w.id === f.id) f.q = w.q;
          if (f.q && !brennt()) {
            GGFEUER.einlegen(f.q);
            if (SFX.match) SFX.match();
            GGFEUER.anzuenden(f.q);
          }
        },
        aus: () => f.q && GGFEUER.nachlegen(f.q),
      });
      if (K.art !== 'stock')
        nimmt.forEach(([k], i) =>
          L.push(
            trag({
              ding: S[k].ding,
              o: { k: i },
              von: kp,
              nach: ziel,
              da: () => {
                topfZeig((i + 1) / nimmt.length, 0);
                if (K.art === 'topf') GGFEUER.klang('wasser', [f.x, f.y], 0.3);
                else GGFEUER.klang('zischen', [f.x, f.y], 0.8);
                dampfe(ziel(), 2);
              },
            })
          )
        );
      // it cooks: some seconds for the minutes, a spoon goes round, steam rises
      const dauer = clamp(q.r.min * 0.22, 5.5, 9);
      let naechst = 0,
        satz = 0,
        stock = null;
      L.push({
        d: dauer,
        lauf(k, dt) {
          naechst -= dt;
          if (naechst <= 0) {
            naechst = 0.24;
            if (K.art !== 'glut' && K.art !== 'stock') dampfe(ueberTopf(HOOK - 0.12), 1, K.art === 'topf' ? 1.15 : 0.9);
            else if (Math.random() < 0.3) dampfe(K.g.localToWorld(v3(0.2, 0.3, 0.2)), 1, 0.7);
            if (Math.random() < 0.25) GGFEUER.klang(K.art === 'pfanne' ? 'zischen' : 'knistern', [f.x, f.y], 0.9);
          }
          if (satz === 0 && k > 0.12) PLAY.think(g.schritte[++satz], 3200);
          else if (satz === 1 && k > 0.62) PLAY.think(g.schritte[++satz], 3200);
          if (K.art === 'topf') {
            // the spoon in the pot
            const w = k * dauer * 3.1,
              c = ueberTopf(HOOK - 0.283 + 0.075);
            ruehre(v3(c.x + cos(w) * 0.055, c.y, c.z + sin(w) * 0.055));
          } else if (K.art === 'pfanne') {
            topfZeig(1, k);
            // the pan is given a shake now and then
            K.topf.position.x = abs(sin(k * 9)) > 0.8 ? 0.012 * sin(k * 260) : 0;
          } else if (K.art === 'stock') {
            const gar = round(k * 5) / 5,
              h = v3().copy(ruhe('R')).addScaledVector(_f, 0.16).addScaledVector(AUF, 0.1),
              e = K.g.localToWorld(v3(0, 0.62, 0)).addScaledVector(_f, -0.3),
              d = v3().copy(e).sub(h).normalize();
            if (!stock || stock.gar !== gar) {
              const m = stock && stock.m;
              stock = { gar, m: m || B.mesh([], 'stockbrot') };
              if (!m) {
                stock.m.matrixAutoUpdate = false;
                scene.add(stock.m);
              }
              B.setze(stock.m, [{ ding: 'stockbrot', o: { k: 1, gar } }]);
            }
            const M = F.reihe(
              F.entlang([h.x - d.x * 0.12, h.y - d.y * 0.12, h.z - d.z * 0.12], [d.x, d.y, d.z]),
              F.um.y(k * 9)
            );
            stock.m.matrix.set(M[0], M[1], M[2], M[9], M[3], M[4], M[5], M[10], M[6], M[7], M[8], M[11], 0, 0, 0, 1);
            stock.m.matrixWorldNeedsUpdate = true;
            hand('R', h, 'grip');
          }
        },
        aus() {
          ruehre(null);
          if (stock) {
            stock.m.removeFromParent();
            stock.m.geometry.dispose();
            stock = null;
          }
          CLOCK.t += q.r.min;
          if (CLOCK.ui) CLOCK.ui();
        },
      });
      L.push({ d: 0.4 });
      spiele(L, () => fertigGekocht(f, s, g));
    });
    return g;
  }
  function fertigGekocht(f, s, g) {
    auf();
    U.n.gerichte++;
    G.korbWeg();
    tisch(f, s);
    U.tisch.essen = g;
    if (g.glaeser) {
      insVorrat(g);
      topfZeig(0.15);
    } else {
      topfZeig(0.4, 1);
      toast(g.name + ' ist fertig – der Tisch neben dem Feuer ist gedeckt.', 3600);
    }
    decke(1);
    PLAY.think(g.wort, 5200);
    G.speichere();
    G.neu();
    KERN.emit('ernte:gekocht', { id: g.id, name: g.name, glaeser: g.glaeser || 0 });
    // turn to the table
    if (P.mode === 'walk') {
      const t = U.tisch.o;
      P.yaw = (atan2(t.x - P.x, t.y - P.y) * 180) / PI;
      P.pitch = -16;
    }
    markDirty(true);
  }
  // the jars from the table go into the rack
  function insRegal() {
    let n = 0;
    for (const q of G.Z.glaeser)
      if (q.st) {
        q.st = false;
        n++;
      }
    if (!n) return 0;
    if (U.tisch && U.tisch.essen && U.tisch.essen.glaeser) {
      raeum(U.tisch.g);
      U.tisch = null;
    }
    regalBau();
    regalInhalt();
    G.speichere();
    G.neu();
    return n;
  }
  // ---------------- eating ----------------
  // the cup in the hand while one drinks (null: back on the table)
  let BE = null;
  function becher(p, g) {
    if (!p) {
      if (BE) {
        BE.removeFromParent();
        BE.geometry.dispose();
        BE = null;
        if (U.tisch) {
          U.tisch.hand = false;
          decke(U.tisch.rest);
        }
      }
      return;
    }
    if (!BE) {
      BE = B.mesh(
        [
          {
            ding: 'becher',
            o: { k: 0, c: g.tee },
            M: F.reihe(F.um.y(-PI / 2 - (P.yaw * PI) / 180), F.an(-0.055, -0.045, 0)),
          },
        ],
        'becher'
      );
      scene.add(BE);
      U.tisch.hand = true;
      decke(1);
    }
    BE.position.copy(p);
  }
  function iss() {
    const T = U.tisch;
    if (!T || !T.essen || T.essen.glaeser || SP.L) return false;
    const p = T.g.localToWorld(v3(-0.04, 0, 0.62)),
      m = T.g.localToWorld(v3(0, TH, 0.0)),
      yaw = (atan2(m.x - p.x, -(m.z - p.z)) * 180) / PI,
      g = T.essen;
    if (CAM3.on) {
      SP.v3 = true;
      setView3(false, true);
    }
    PLAY.sit({
      x: p.x,
      y: -p.z,
      eye: T.g.position.y + 1.18,
      yaw,
      pitch: -27,
      kind: 'isst',
      lock: true,
      lockMsg: '',
      leaveLabel: '',
      primary: () => {},
      primaryLabel: () => '',
      onLeave: () => SP.L && spielEnde(),
    });
    const teller = () =>
        T.g.localToWorld(
          g.art === 'tee' ? v3(-0.1 + 0.05, TH + 0.055, 0.17) : v3(0, TH + (g.art === 'topf' ? 0.07 : 0.035), 0.17)
        ),
      mund = () => v3().copy(cam.position).addScaledVector(AUF, -0.13).addScaledVector(_f, 0.13),
      L = [{ d: 0.8, an: () => G.ton('korb', 0.6) }];
    const N = 5;
    for (let i = 0; i < N; i++)
      L.push({
        d: 1.25,
        lauf(k) {
          const a = teller(),
            b = mund();
          if (k < 0.25) hp.lerpVectors(i ? b : ruhe('R'), a, glatt(k / 0.25));
          else if (k < 0.4) hp.copy(a).y += 0.012 * sin(k * 40);
          else hp.lerpVectors(a, b, glatt((k - 0.4) / 0.6));
          hand('R', hp, 'grip');
          if (Math.random() < 0.05 && (g.art === 'topf' || g.tee)) dampfe(teller(), 1, 0.45);
          if (g.art === 'tee') becher(k > 0.3 ? hp : null, g);
        },
        aus: () => {
          T.rest = 1 - (i + 1) / N;
          decke(T.rest);
          G.ton('korb', 0.35);
        },
      });
    spiele(L, () => {
      becher(null, g);
      auf();
      T.essen = Object.assign({}, g, { leer: true });
      T.zeit = 60;
      PLAY.think(
        {
          topf: 'Das wärmt bis in die Zehen.',
          pfanne: 'Aus dem eigenen Beet schmeckt es eben anders.',
          glut: 'Rauch, Salz und Butter – mehr braucht es nicht.',
          tee: 'Heiß und selbst gepflückt.',
          stock: 'Außen knusprig, innen weich.',
        }[g.art] || 'Das war gut.',
        4200
      );
      KERN.emit('ernte:gegessen', { id: g.id });
      G.neu();
    });
    return true;
  }
  KERN.act({
    id: 'ggernte:tisch',
    r: 2,
    gest3: null,
    get prio() {
      return 0.4 + vorGriff();
    },
    label: () => {
      const T = U.tisch;
      if (!T || !T.essen || SP.L || PLAY.seat) return null;
      if (T.essen.glaeser) return 'Gläser ins Regal bringen';
      return T.essen.leer ? 'Abräumen' : 'Hinsetzen und essen · ' + T.essen.name;
    },
    pos: () => {
      const T = U.tisch;
      if (!T) return null;
      const p = T.g.position;
      return [p.x, -p.z, p.y + TH];
    },
    run: () => {
      const T = U.tisch;
      if (T.essen.glaeser) {
        insRegal();
        zumRegal();
      } else if (T.essen.leer) {
        raeum(T.g);
        U.tisch = null;
        markDirty(true);
      } else iss();
    },
  });
  // ================================================ every frame ================================================
  let uhr = 0;
  KERN.tick(dt => {
    if (U.warte) {
      const w = U.warte;
      w.t -= dt;
      if (safe(w.ob, false)) {
        U.warte = null;
        safe(w.dann);
      } else if (w.t <= 0) U.warte = null;
    }
    if (SP.L) spielTick(min(dt, 0.1));
    if (DAMPF.length) dampfTick(min(dt, 0.1));
    uhr -= dt;
    if (uhr > 0) return;
    uhr = 0.8;
    // the pot steams on while the fire burns and someone is near
    const K = U.koch;
    if (K && !SP.L) {
      const d = hypot(P.x - K.f.x, P.y - K.f.y);
      if ((!K.herd && !GB3D.LIVE.has(K.f.id)) || d > (K.herd ? 14 : 60)) {
        raeum(K.g);
        U.koch = null;
        if (U.tisch) {
          insRegal();
          if (U.tisch) raeum(U.tisch.g);
          U.tisch = null;
        }
        markDirty(true);
      } else if (
        d < 9 &&
        K.art === 'topf' &&
        K.voll > 0.2 &&
        K.f.q &&
        GGFEUER.zustand(K.f.q) &&
        GGFEUER.zustand(K.f.q).brennt
      )
        dampfe(ueberTopf(HOOK - 0.12), 1, 0.9);
    }
    // the rack is there once there is something for it
    if (
      !U.regal &&
      (G.Z.trocken.length || G.Z.glaeser.some(q => !q.st)) &&
      hypot(P.x - BLD.bungalow.c[0], P.y - BLD.bungalow.c[1]) < 90
    )
      regalBau();
    if (U.regal) {
      // (another draft may have moved the bungalow)
      const o = regalOrt();
      if (hypot(o.x - U.platz.x, o.y - U.platz.y) > 0.02) stelleRegal();
      regalInhalt();
    }
  }, 'gg/gg_ernte_kueche');
  // jars left on the table when the page was closed stand in the rack
  for (const q of G.Z.glaeser) q.st = false;
  // ================================================ the sheet's columns ================================================
  function korbKnoepfe() {
    const n = bundeImKorb().reduce((a, q) => a + q.n, 0);
    let h = '<div class="gg-er-knoepfe">';
    if (n)
      h += `<button type="button" class="gg-btn sm" data-akt="aufhaengen">${n === 1 ? 'Bund' : n + ' Bund'} zum Trocknen aufhängen</button>`;
    if (E.korb.hat(G.Z.korb, 'apfel') >= 0.45)
      h += '<button type="button" class="gg-btn sm" data-akt="ringe">Apfelringe auffädeln</button>';
    return h + '</div>';
  }
  function html(bild) {
    const Z = G.Z,
      t = G.tag();
    let h = '<div class="gg-er-t"><h4>Vorrat</h4><div class="gg-er-l">';
    if (Z.trocken.length || Z.glaeser.length) {
      const je = new Map();
      for (const q of Z.trocken) {
        const k = q.s + q.tag;
        je.set(k, Object.assign(je.get(k) || { s: q.s, tag: q.tag, n: 0 }, { n: (je.get(k) ? je.get(k).n : 0) + 1 }));
      }
      for (const q of je.values()) {
        const tr = E.trocken(q.s, t - q.tag),
          ring = q.s === 'ring';
        h += `<div class="gg-er-z" style="cursor:default">${ring ? `<img alt="" src="${B.bildchen('apfelring', { k: 1, trocken: 1 })}">` : `<img alt="" src="${B.bildchen(S[q.s].ding, { k: 1, trocken: round(E.welk(q.s, t - q.tag) * 4) / 4 })}">`}<span><b>${ring ? 'Apfelringe' : esc((q.n > 1 ? q.n + ' Bund ' : 'Ein Bund ') + S[q.s].n)}</b><small>${tr >= 1 ? 'fertig getrocknet' : 'hängt, noch ' + max(1, Math.ceil(E.DATEN.TROCKNEN[q.s] - (t - q.tag))) + ' Tage'}</small></span></div>`;
      }
      const G2 = new Map();
      for (const q of Z.glaeser) G2.set(q.name, { q, n: (G2.get(q.name) ? G2.get(q.name).n : 0) + 1 });
      for (const { q, n } of G2.values())
        h += `<div class="gg-er-z" style="cursor:default"><img alt="" src="${B.bildchen('glas', { k: 1, c: q.c, d: q.d, stoff: q.stoff || undefined })}"><span><b>${esc(q.name)}</b><small>${n === 1 ? 'ein Glas' : n + ' Gläser'}</small></span></div>`;
      h += '<div class="gg-er-knoepfe">';
      if (Z.trocken.some(q => E.trocken(q.s, t - q.tag) >= 1))
        h += '<button type="button" class="gg-btn sm" data-akt="abnehmen">In Gläser füllen</button>';
      else if (Z.trocken.length)
        h += '<button type="button" class="gg-btn sm" data-akt="woche">Eine Woche später</button>';
      h += '<button type="button" class="gg-btn sm" data-akt="regal">Zum Regal</button></div>';
    } else
      h +=
        '<p class="gg-leise">Noch leer. Kräuter trocknen kopfüber unter dem Vordach vom Bungalow, Gläser stehen dort im Regal.</p>';
    h += '</div></div>';
    // cooking: what goes now comes first
    const L = E.rezepte(Z.korb).sort((a, b) => (b.geht ? 1 : 0) - (a.geht ? 1 : 0) || a.fehlt.length - b.fehlt.length);
    h += '<div class="gg-er-t"><h4>Kochen und einmachen</h4><div class="gg-er-l">';
    for (const q of E.tees(Z.korb, Z, t).slice(0, 2))
      h += `<div class="gg-er-r"><img alt="" src="${B.bildchen('becher', { k: 1, c: q.c })}"><span><b>${esc(q.name)}</b><small>${q.frisch ? 'aus frischem Kraut' : 'aus dem eigenen Vorrat'} · ${q.min} Minuten</small></span><button type="button" class="gg-btn sm" data-akt="tee" data-r="${q.s}">Aufgießen</button></div>`;
    for (const q of L) {
      const g = E.gericht(q),
        b =
          g.art === 'glas'
            ? B.bildchen('glas', { k: 1, c: g.c || '#b3231f', d: g.d, stoff: g.stoff || undefined })
            : g.art === 'topf'
              ? B.bildchen('schuessel', { k: 1, c: g.c, d: g.d, stuecke: g.stuecke, kraut: true })
              : g.art === 'pfanne'
                ? B.bildchen('pfanne', { k: 1, inhalt: g.inhalt, braun: 0.8 })
                : B.bildchen(g.art === 'glut' ? 'glutkartoffel' : 'brotkorb', { k: 1 }),
        zu = q.nimmt.map(([s, kg]) => (S[s].bund ? S[s].n : E.gewicht(kg) + ' ' + S[s].n)).join(', ');
      h += `<div class="gg-er-r${q.geht ? '' : ' zu'}">${b ? `<img alt="" src="${b}">` : ''}<span><b>${esc(g.name)}</b><small>${esc(q.geht ? (zu ? zu + ' · ' : 'Mehl, Hefe, Salz · ') + q.r.min + ' Minuten' + (g.art === 'glas' && hausDa() ? ' · Herd im Bungalow' : '') : E.fehltSatz(q))}</small></span>${q.geht ? `<button type="button" class="gg-btn sm" data-akt="koche" data-r="${q.r.id}">${g.art === 'glas' ? 'Einkochen' : 'Kochen'}</button>` : ''}</div>`;
    }
    h += '</div></div>';
    return h;
  }
  function klick(a, d) {
    if (a === 'aufhaengen') return aufhaengen();
    if (a === 'ringe') return ringe();
    if (a === 'abnehmen') return abnehmen();
    if (a === 'woche') {
      G.tage(7);
      regalInhalt();
      return;
    }
    if (a === 'regal') {
      insRegal();
      return zumRegal();
    }
    if (a === 'hierher') return regalHierher();
    if (a === 'koche') return koche(d.r);
    if (a === 'tee') return koche('', { tee: d.r });
  }
  // natur-korb: hands, steam, a fixed place for the eyes, one step after the other – for gg/gg_korb.js and gg/gg_kochen.js
  const BUEHNE = {
    spiele,
    trag,
    hand,
    ruhe,
    platz,
    auf,
    hinUnd,
    dampfe,
    ruehre,
    blick,
    raeum,
    hausDa,
    imHaus,
    HERD,
    // 1: the trunk stays upright, only the head bends down over the worktop (gg/gg_ernte_hand.js); 0: it goes with the look
    rumpf: auf => (HAND.auf = auf),
    // out of the look over the shoulder first; back into it at the end (auf)
    drittes(f) {
      SP.v3 = true;
      setView3(false, true);
      f();
    },
  };
  return {
    U,
    SP,
    B: BUEHNE,
    ende: spielEnde,
    klick,
    html,
    korbKnoepfe,
    regalBau,
    regalInhalt,
    regalHierher,
    zumRegal,
    vorRegal,
    aufhaengen,
    ringe,
    abnehmen,
    insRegal,
    feuer,
    feuerSetzen,
    koche,
    iss,
    tee: s => koche('', { tee: s }),
    zustand: () => ({
      regal: U.regal ? { x: U.platz.x, y: U.platz.y, tris: U.inhalt.geometry.index.count / 3 } : null,
      trocken: G.Z.trocken.map(q => ({ s: q.s, tage: G.tag() - q.tag, fertig: E.trocken(q.s, G.tag() - q.tag) >= 1 })),
      glaeser: G.Z.glaeser.map(q => q.name),
      spielt: SP.L ? SP.i + 1 + '/' + SP.L.length : '',
      koch: U.koch ? { art: U.koch.art, voll: U.koch.voll } : null,
      tisch: U.tisch
        ? {
            name: U.tisch.essen && U.tisch.essen.name,
            leer: !!(U.tisch.essen && U.tisch.essen.leer),
            rest: U.tisch.rest,
            x: U.tisch.o.x,
            y: U.tisch.o.y,
          }
        : null,
      dampf: DAMPF.filter(q => q.an).length,
      n: U.n,
    }),
  };
})();
window.GGERNTEKUECHE = GGERNTEKUECHE;
