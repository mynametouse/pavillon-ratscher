// ===================== natur-korb 6: cooking in a kitchen from just what lies in the basket (GGKOCHEN) =====================
// Falko, 24.12.2026: „… oder wenn ich damit in der küche etwas schönes kochen könnte“. The basket on the worktop (or beside it): the kitchen offers up to three dishes
// that these very things give (gplan/gp_gerichte.js), as small pictures in the row of the action button – E cooks the first, 2 and 3 the others. No window. Then one's
// own hands wash, cut, put it in the pot or the pan, stir, and serve; the plate stands there and is carried wherever one likes (gg/gg_korb.js).
// Kitchens: the bungalow's (garden/bungalow.js), the caravan's, every „Kleine Küche“ and every outdoor kitchen set in the planner. Each is told by a few places in
// its own frame, x to the cook's right, y away from the cook, z up:
//   { id, name, W(x, y, z) → Vector3, H: where one looks (deg), z: worktop, boden, brett: [x, y], hahn: [x, y, z] | null, platte: [x, y, z], ofen: [x, y, z] | null, gas,
//     ich: [x, y], leer(an): takes away what stands on the plate }
//   GGKOCHEN.kueche()  the one in reach    .vorschlaege()    .koche(i, sofort)    .zustand()  (tests)
import * as THREE from 'three';
import { $, cam, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { PLAY, SFX } from '../game/play.js';
import { CAM3 } from '../game/player.js';
import { P } from '../game/walkable.js';
import { HUD } from '../game/hud.js';
import { CLOCK } from '../time/clock.js';
import { BLD, worldOf } from '../garden/site_base.js';
import { CV } from '../garden/carport.js';
import { GPERNTE as E } from '../gplan/gp_ernte.js';
import { GPGERICHTE } from '../gplan/gp_gerichte.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GGINNEN } from './gg_innen.js';
import { GGFEUER } from './gg_feuer.js';
import { GGERNTEBILD as B } from './gg_ernte_bild.js';
import { GGERNTE as G } from './gg_ernte.js';
import { GGERNTEKUECHE as KU } from './gg_ernte_kueche.js';
import { GGABLAGE } from './gg_ablage.js';
import { GGKORB } from './gg_korb.js';
export const GGKOCHEN = (() => {
  const F = B.F,
    Q = KU.B,
    S = E.SORTEN,
    { min, max, hypot, sin, cos, atan2, PI, abs, round, floor } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => t * t * (3 - 2 * t),
    v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
    AUF = v3(0, 1, 0);
  const U = {
    K: null,
    L: [],
    sig: '',
    el: null,
    zeigt: false,
    C: null,
    nach: null,
    t: 0,
    n: { gekocht: 0 },
    gesagt: '',
  };
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg/gg_kochen', e);
      return d;
    }
  };
  // ---------------- the kitchens ----------------
  // a frame from a point on the counter's front, its heading, and the height of the floor
  const rahmen = (x0, y0, H, z0) => {
    const h = (H * PI) / 180,
      rx = cos(h),
      ry = -sin(h),
      vx = sin(h),
      vy = cos(h);
    return (x, y, z) => v3(x0 + x * rx + y * vx, z0 + z, -(y0 + x * ry + y * vy));
  };
  let WAHL = [];
  // the bungalow: the origin at the worktop's front edge before the sink, one looks to the front gable
  function bungalow() {
    if (!Q.hausDa()) return null;
    const b = BLD.bungalow,
      [x0, y0] = worldOf(b, 1.78, 1.58),
      W = rahmen(x0, y0, b.az, 0),
      topf = window.HAUS1 && window.HAUS1.TOPF;
    return {
      id: 'bungalow',
      name: 'Küche im Bungalow',
      W,
      H: b.az,
      z: topf ? 1.046 : 1.041,
      boden: 0.14,
      brett: [0, 0.19],
      hahn: [0, 0.378, 1.215],
      grund: 0.9,
      // the second plate; while one cooks the pot that stands there makes room
      platte: topf ? [0.58, 0.44, 1.057] : [0.57, 0.18, 1.042],
      ofen: [0.685, 0.01, 0.53],
      ich: [0.04, -0.33],
      leer: an => topf && (topf.visible = !an),
    };
  }
  // a „Kleine Küche“ of the planner (gg/gg_dinge_innen_b.js BAU.kuechenzeile): its own frame has the front at +y (three's −z), seen from there x runs to the left
  function zeile(id, L, q) {
    const g = q.g,
      W = (x, y, z) => g.localToWorld(v3(-x, z, y - 0.3)),
      o = W(0, 0, 0),
      w = W(0, 1, 0);
    return {
      id: 'zeile:' + id + ':' + q.i,
      name: 'Kleine Küche',
      W,
      H: (atan2(w.x - o.x, -(w.z - o.z)) * 180) / PI,
      z: 0.905,
      boden: o.y,
      brett: [0.3, 0.16],
      hahn: [0.31, 0.395, 1.1],
      grund: 0.75,
      platte: [-0.45, 0.3, 0.945],
      ofen: null,
      gas: true,
      ich: [0.12, -0.36],
      lokal: true,
    };
  }
  // an outdoor kitchen: its modules tell where one cuts, washes, cooks (gbau/gb_mehr_hirnholz.js reihe)
  function draussen(l) {
    const H0 = window.HIRNHOLZ,
      T = H0 && GBKAT.typ(l.it.typ);
    if (!T) return null;
    const { L: R, A } = H0.reihe(T, GBKAT.opts(l.it.typ, l.it.o || {})),
      ih = A.indexOf('gas') >= 0 ? A.indexOf('gas') : A.indexOf('holz');
    if (ih < 0) return null;
    // one cuts on the module next to the fire
    let ib = -1;
    A.forEach((a, i) => {
      if (a === 'arbeit' && (ib < 0 || abs(i - ih) < abs(ib - ih))) ib = i;
    });
    const is = A.indexOf('spuele'),
      P3 = (C, x, y) => GB3D.toSite(l.r, C.x + x * cos(C.w) - y * sin(C.w), C.y + x * sin(C.w) + y * cos(C.w)),
      m = R[ib < 0 ? ih : ib],
      vorn = P3(m, 0, 0.36),
      hint = P3(m, 0, -0.3),
      h = atan2(hint[0] - vorn[0], hint[1] - vorn[1]),
      H = (h * 180) / PI,
      W = rahmen(vorn[0], vorn[1], H, l.gz),
      ort = q => {
        const dx = q[0] - vorn[0],
          dy = q[1] - vorn[1];
        return [dx * cos(h) - dy * sin(h), dx * sin(h) + dy * cos(h)];
      },
      gas = A[ih] === 'gas',
      hd = ort(gas ? P3(R[ih], 0.145, -0.02) : P3(R[ih], R[ih].b * 0.21, 0.06)),
      be = is < 0 ? null : ort(P3(R[is], 0, -0.06));
    if (hypot(hd[0], hd[1]) > 2) return null;
    return {
      id: 'draussen:' + l.it.id,
      name: 'Außenküche',
      W,
      H,
      z: 0.905,
      boden: l.gz,
      // (on its own board lies a loaf: beside it, towards the fire)
      brett: [ib < 0 ? -0.42 : hd[0] < 0 ? -0.17 : -0.23, 0.22],
      hahn: be && hypot(be[0], be[1]) < 1.7 ? [be[0], be[1], 1.16] : null,
      grund: 0.78,
      platte: [hd[0], hd[1], gas ? 0.948 : 0.927],
      ofen: null,
      gas,
      ich: [ib < 0 ? -0.42 : -0.17, -0.34],
      lokal: true,
    };
  }
  // … and the caravan's in the carport (garden/details_haus2_innen.js): a round sink, two flames, the espresso pot makes room
  function wagen() {
    const C = CV.anchor;
    if (!C || !CV.inside(P.x, P.y, P.feet + 1)) return null;
    const W = (x, y, z) => C.localToWorld(v3(-x, CV.zf + z, 0.5 + y)),
      o = W(0, 0, 0),
      w = W(0, 1, 0);
    return {
      id: 'wagen',
      name: 'Küche im Wohnwagen',
      W,
      H: (atan2(w.x - o.x, -(w.z - o.z)) * 180) / PI,
      z: 0.932,
      boden: o.y,
      brett: [0.27, 0.15],
      hahn: [0.3, 0.33, 1.09],
      grund: 0.8,
      platte: [-0.45, 0.28, 0.967],
      ofen: null,
      gas: true,
      ich: [0.1, -0.4],
      lokal: true,
      leer: an => {
        for (const c of C.children) if (c.userData.haus2 === 'wohnwagen:kanne') c.visible = !an;
      },
    };
  }
  function kuechen() {
    const L = [],
      nah = (x, y) => hypot(x - P.x, y - P.y) < 6;
    const b = BLD.bungalow;
    if (b && nah(b.c[0], b.c[1])) {
      const k = bungalow();
      if (k) L.push(k);
    }
    for (const [id, e] of GGINNEN.ALL) {
      const l = GB3D.LIVE.get(id);
      if (!l || !nah(l.it.x, l.it.y)) continue;
      for (const q of e.things) if (q.e.d === 'kuechenzeile' && q.g && q.g.visible !== false) L.push(zeile(id, l, q));
    }
    for (const l of GB3D.LIVE.values())
      if (/^(hirnkueche|kuechenmodul)/.test(l.it.typ) && nah(l.it.x, l.it.y)) {
        const k = draussen(l);
        if (k) L.push(k);
      }
    const w = wagen();
    if (w && nah(w.W(0, 0, 0).x, -w.W(0, 0, 0).z)) L.push(w);
    return L;
  }
  const hoehe = (K, z) => K.W(0, 0, z).y;
  // the kitchen one stands in with the basket at hand: on its worktop, or no farther than a long arm beside it
  function suche() {
    const o = G.U.steht;
    if (!o || P.mode !== 'walk') return null;
    let best = null,
      d0 = 1.95;
    for (const K of WAHL) {
      const p = K.W(...K.brett, K.z),
        d = hypot(p.x - o.x, -p.z - o.y),
        i = hypot(p.x - P.x, -p.z - P.y);
      // (the same storey, the same side of the wall: one stands before the counter, not behind it)
      const v = K.W(K.brett[0], K.brett[1] - 1, K.z),
        davor = (P.x - p.x) * (v.x - p.x) + (-P.y - p.z) * (v.z - p.z) > 0;
      if (d > d0 || i > 2.1 || !davor || abs(p.y - (P.feet + 0.9)) > 0.45) continue;
      d0 = d;
      best = K;
    }
    return best;
  }
  // ---------------- what it offers ----------------
  function vorschlaege() {
    const K = U.K;
    if (!K || !G.Z.korb.length) return [];
    const h = floor((CLOCK.t % 1440) / 60),
      sig = K.id + h + JSON.stringify(G.Z.korb.map(q => [q.s, q.kg]));
    if (sig !== U.sig) {
      U.sig = sig;
      U.L = safe(() => GPGERICHTE.vorschlaege(G.Z.korb, { ofen: !!K.ofen, h, tag: G.tag() }), []);
    }
    return U.L;
  }
  const esc = G.esc;
  function mache() {
    if (U.el) return U.el;
    const row = $('actrow');
    if (!row) return null;
    const el = document.createElement('span');
    el.id = 'ggkoch';
    el.hidden = true;
    row.insertBefore(el, row.firstChild);
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      b.blur();
      koche(+b.dataset.i);
    });
    return (U.el = el);
  }
  let html0 = '';
  // E is the first of them only while the button means the basket: one can look at the kettle meanwhile
  let eins = true;
  function taste() {
    const an = !!PLAY.best && PLAY.best.id === 'ggkorb';
    if (an === eins || !U.el) return;
    eins = an;
    U.el.classList.toggle('anderes', !an);
    const b = U.el.querySelector('kbd');
    if (b) b.textContent = an ? 'E' : '1';
  }
  function zeige(an) {
    U.zeigt = an;
    if (an) {
      const el = mache();
      if (!el) return;
      const h = U.L.map(
        (v, i) =>
          `<button type="button" data-i="${i}" title="${esc(v.nimmt.map(([s, kg]) => E.menge(s, kg)).join(', '))}"><img alt="" src="${B.bildchen('gericht', { g: v.g }, 46)}"><b>${esc(v.name)}</b><kbd>${i ? i + 1 : 'E'}</kbd></button>`
      ).join('');
      if (h !== html0) {
        el.innerHTML = html0 = h;
        el.classList.remove('anderes');
        eins = true;
      }
      el.hidden = false;
      document.body.dataset.ggkoch = '1';
      taste();
    } else {
      if (U.el) U.el.hidden = true;
      delete document.body.dataset.ggkoch;
    }
  }
  // hands free, the basket set down, nothing under way
  const frei = () => !G.U.trage && !GGKORB.S.zug && !KU.SP.L && !PLAY.seat && !G.U.lauf && GGKORB.traegt() !== 'teller',
    bereit = () => !!U.K && frei();
  // 2 and 3 choose the others (1 the first). In the planner the frame hands out the keys, its quick bar makes room meanwhile (gg/gg_schnell.js sichtbar);
  // elsewhere they are taken before the game's bar of things gets them
  const waehlt = i => U.zeigt && !!U.L[i];
  (window.GGQ = window.GGQ || []).push(g => {
    for (let i = 0; i < 3; i++) g.taste(String(i + 1), e => e.repeat || koche(i), { wenn: () => waehlt(i) });
  });
  window.addEventListener(
    'keydown',
    e => {
      if ((window.GG && GG.on) || e.repeat || e.ctrlKey || e.metaKey || e.altKey || HUD.open || HUD.invOpen) return;
      const m = /^[1-3]$/.exec(e.key || '');
      if (!m || !waehlt(+m[0] - 1)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      koche(+m[0] - 1);
    },
    true
  );
  // … E and Q through the basket's own entry (gg/gg_korb.js)
  GGKORB.kueche = {
    e: () => {
      if (U.nach && bei(U.nach.K) && !KU.SP.L)
        return { label: U.nach.g.art === 'brot' ? 'Noch eins streichen' : 'Noch einen Teller füllen', run: nachschlag };
      if (!U.zeigt || !U.L.length) return null;
      return { label: U.L[0].name + ' kochen', run: () => koche(0) };
    },
    q: () => {
      const o = G.U.steht;
      if (!o || !U.zeigt || PLAY.seat) return null;
      return { label: 'Korb mitnehmen', run: () => GGKORB.korbNehmen() };
    },
    leute: () => leute(),
  };
  const bei = K => {
    const p = K.W(...K.brett, K.z);
    return hypot(p.x - P.x, -p.z - P.y) < 1.9;
  };
  // who is there to eat along: guests, the neighbours, the other player
  function leute() {
    const L = [],
      nah = (x, y) => hypot(x - P.x, y - P.y) < 3.2;
    const N = window.NPCS;
    for (const k of ['hubert', 'ronald'])
      if (N && N[k] && N[k].fig && N[k].fig.g.visible && nah(N[k].x, N[k].y))
        L.push(k === 'hubert' ? 'Hubert' : 'Ronald');
    const F = window.GGGAESTE && GGGAESTE.S.stand === 'laeuft' ? GGGAESTE.S.F : null;
    for (const a of (F && F.G) || []) if (/^(sitzt|steht|setzt)$/.test(a.zust) && nah(a.x, a.y)) L.push(a.name);
    return L.slice(0, 6);
  }
  // ================================================ the cooking ================================================
  const _p = v3(),
    _a = v3(),
    _b = v3();
  const punkt = p => (typeof p === 'function' ? p() : p);
  // a hand on its place; how far that is tells the eyes how far to lean over (schau)
  function greif(C, sd, p, pose) {
    Q.hand(sd, p, pose);
    lehne(C, p);
  }
  function lehne(C, p) {
    const W = C.weit || (C.weit = { p: v3(), an: false });
    if (W.an && W.p.distanceToSquared(cam.position) >= p.distanceToSquared(cam.position)) return;
    W.p.copy(p);
    W.an = true;
  }
  // the right hand along points: P [[share of the time, place], …]; `teil` is in it from h[0] to h[1]
  function weg(C, o) {
    let m = null,
      an = false,
      los = false;
    const lass = () => {
      if (m) {
        m.removeFromParent();
        m.geometry.dispose();
        m = null;
      }
    };
    return {
      d: o.d,
      an: () => {
        if (o.satz) PLAY.think(o.satz, 3600);
        if (o.an) o.an();
      },
      lauf(k, dt) {
        const W = o.P;
        let i = 1;
        while (i < W.length - 1 && k > W[i][0]) i++;
        const a = punkt(W[i - 1][1]),
          b = punkt(W[i][1]),
          u = glatt(clamp((k - W[i - 1][0]) / (W[i][0] - W[i - 1][0] || 1), 0, 1));
        _p.lerpVectors(a, b, u);
        const w = a.distanceTo(b);
        if (w > 0.12) _p.y += sin(u * PI) * min(0.12, w * 0.22);
        if (o.auch) o.auch(k, dt, _p);
        const haelt = k >= o.h[0] && k < o.h[1];
        if (haelt && !an) {
          an = true;
          if (o.nimmt) o.nimmt();
          if (o.teil) {
            m = B.mesh(o.teil, 'hand');
            m.userData.keineAblage = true;
            C.g.add(m);
          }
        }
        if (m) {
          m.position.copy(_p);
          if (o.tief) m.position.y -= o.tief;
          m.rotation.y = C.r + (o.dreh || 0);
        }
        if (!haelt && an && !los) {
          los = true;
          lass();
          if (o.da) o.da();
        }
        greif(C, 'R', _p, haelt || (k > o.h[0] - 0.06 && k < o.h[1] + 0.03) ? 'grip' : 'relax');
        if (o.links) Q.hand('L', punkt(o.links), 'relax');
        schau(C, o.blick, dt);
      },
      aus() {
        lass();
        if (!los) {
          los = true;
          if (!an && o.nimmt) o.nimmt();
          if (o.da) o.da();
        }
        if (o.aus) o.aus();
      },
    };
  }
  // the eyes and the feet go to where the work is, softly
  function schau(C, w, dt = 0.03, eng = 0) {
    const s = PLAY.seat;
    if (!s || s !== C.sitz) return;
    const z = punkt(w || C.b),
      k = 1 - Math.exp(-dt * 4.2),
      // one stands before what one does, a step back from the counter, and goes along it
      d0 = clamp((z.x - C.b.x) * C.re.x + (z.z - C.b.z) * C.re.z, -2.4, 2.4),
      q = d0 - clamp(d0, -0.24, 0.24);
    let x = C.ich.x + C.re.x * q,
      y = -(C.ich.z + C.re.z * q),
      eye = C.boden + 1.6 - eng;
    // what the hand goes for has to be within the arm: one leans over
    const W = C.weit;
    if (W && W.an) {
      W.an = false;
      const ux = W.p.x - x,
        uy = -W.p.z - y,
        uz = W.p.y - (eye - 0.26),
        l = hypot(ux, uy, uz) || 1,
        zu = clamp(l - 0.55, 0, 0.38) / l;
      x += ux * zu;
      y += uy * zu;
      eye += uz * zu * 0.8;
    }
    s.x += (x - s.x) * k;
    s.y += (y - s.y) * k;
    s.eye += (eye - s.eye) * k;
    const dx = z.x - s.x,
      dy = -z.z - s.y,
      yaw = (atan2(dx, dy) * 180) / PI,
      pitch = clamp((atan2(z.y - s.eye, max(0.25, hypot(dx, dy))) * 180) / PI + 5, -68, 0);
    let d = yaw - P.yaw;
    d = ((((d + 180) % 360) + 360) % 360) - 180;
    P.yaw += d * k;
    P.pitch += (pitch - P.pitch) * k;
  }
  let WASSER = null;
  function wasser(C, an) {
    if (!C.K.hahn) return;
    if (!C.w) {
      if (!WASSER) {
        WASSER = plain({
          color: 0xe6f1f4,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
          roughness: 0.08,
          envMapIntensity: 1.5,
        });
        WASSER.name = 'ernte-wasser';
      }
      const h = C.K.hahn[2] - C.K.grund,
        m = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0042, h, 8, 6), WASSER);
      // it narrows as it falls and trembles a little
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.0008 * sin(p.getY(i) * 60));
      m.position.copy(C.K.W(C.K.hahn[0], C.K.hahn[1], C.K.hahn[2] - h / 2));
      m.renderOrder = 3;
      m.name = 'ernte:wasser';
      C.g.add(m);
      C.w = m;
    }
    C.w.visible = an;
    markDirty();
  }
  const KALT = ['brot', 'quark', 'salat', 'roh', 'strauss'];
  function koche(i, sofort) {
    const v = vorschlaege()[i],
      K = U.K;
    if (!v || !K || !bereit()) return false;
    if (CAM3.on && !sofort) {
      Q.drittes(() => koche(i));
      return true;
    }
    zeige(false);
    raeume();
    GPGERICHTE.nimm(G.Z.korb, v);
    U.sig = '';
    G.speichere();
    const C = buehne(K, v);
    U.C = C;
    U.n.gekocht++;
    const ende = () => {
      Q.rumpf(0);
      Q.auf();
      fertig(C);
    };
    if (sofort) {
      G.fuelle();
      ende();
      return v.g;
    }
    const s = {
      x: P.x,
      y: P.y,
      eye: P.feet + 1.6,
      yaw: P.yaw,
      pitch: P.pitch,
      kind: 'kocht',
      leaveLabel: 'Überspringen',
      primary: () => {},
      primaryLabel: () => '',
      back: [C.ich.x, -C.ich.z, C.boden],
      onLeave: () => KU.SP.L && KU.ende(),
    };
    if (PLAY.carry) PLAY.select(-1, true);
    PLAY.sit(s);
    C.sitz = PLAY.seat;
    Q.rumpf(1);
    if (G.an) G.zeige(false);
    Q.spiele(ablauf(C), ende);
    return true;
  }
  // everything of this cooking in one group: board, what lies on it, pot, knife, water
  function buehne(K, v) {
    const g = new THREE.Group(),
      r = -(K.H * PI) / 180;
    g.name = 'ernte-kochen';
    g.userData.noMerge = true;
    const b = K.W(...K.brett, K.z + 0.034),
      C = {
        K,
        v,
        g,
        r,
        b,
        re: v3(cos(-r), 0, sin(-r)),
        zu: v3(),
        boden: K.lokal ? hoehe(K, 0) : K.boden,
        ich: K.W(...K.ich, 0),
        topf: null,
        auf: null,
        w: null,
        messer: null,
        tel: null,
        sitz: null,
      };
    // to the right along the counter, and towards the cook
    const o = K.W(0, 0, 0),
      rx = K.W(1, 0, 0).sub(o),
      vy = K.W(0, 1, 0).sub(o);
    C.re.copy(rx).setY(0).normalize();
    C.zu.copy(vy).setY(0).normalize().negate();
    // (a frame whose x runs to the left: seen by the cook to the right all the same)
    const h = (K.H * PI) / 180,
      rechts = v3(cos(h), 0, sin(h));
    if (C.re.dot(rechts) < 0) C.re.negate();
    // a board of end grain, half over the sink
    const br = B.mesh(
      [{ ding: 'brett', o: {}, M: F.reihe(F.an(0, -0.034, 0), F.gross(1.72, 1.7, 1.72)) }],
      'kochbrett'
    );
    br.position.copy(b);
    br.rotation.y = r;
    br.userData.ablage = true;
    g.add(br);
    C.br = br;
    C.auf = B.mesh([], 'aufbrett');
    C.auf.position.copy(b);
    C.auf.rotation.y = r;
    g.add(C.auf);
    C.fertig = B.mesh([], 'geschnitten');
    C.fertig.position.copy(b);
    C.fertig.rotation.y = r;
    g.add(C.fertig);
    scene.add(g);
    g.updateMatrixWorld(true);
    if (K.leer) K.leer(true);
    beiseite(C);
    return C;
  }
  // the basket stands where the board goes: to the side, where it is free
  function beiseite(C) {
    const o = G.U.steht,
      dx = o.x - C.b.x,
      dz = -o.y - C.b.z,
      weitWeg = (x, y) => {
        const ax = x - C.b.x,
          az = -y - C.b.z;
        return abs(ax * C.re.x + az * C.re.z) > 0.43 || abs(ax * C.zu.x + az * C.zu.z) > 0.36;
      };
    if (hypot(dx, dz) > 0.7 || weitWeg(o.x, o.y)) return;
    let p = safe(() => GGABLAGE.neben(GGKORB.KORB, o, weitWeg), null),
      art = o.art;
    // no room left up there: down beside one's feet
    for (const x of p ? [] : [-0.6, 0.6, -0.85]) {
      const q = C.K.W(C.K.ich[0] + x, C.K.ich[1], 0),
        u = { x: q.x, y: -q.z, z: C.boden, a: o.a };
      art = 'boden';
      p = safe(() => GGABLAGE.neben(GGKORB.KORB, u, (a, b) => hypot(a - C.ich.x, b + C.ich.z) > 0.42, true), null);
      if (p) break;
    }
    if (!p) return;
    Object.assign(o, { x: p.x, y: p.y, z: p.z, a: p.az, art });
    G.korbSteht();
    GGKORB.speichere();
  }
  // a place on the board: x to the right, y up, z towards the cook
  const auf = (C, x, y, z) =>
    C.b
      .clone()
      .addScaledVector(C.re, x)
      .addScaledVector(C.zu, z)
      .add(_a.set(0, y, 0));
  const herd = (C, y = 0) => {
    const p = C.K.W(...C.K.platte);
    p.y += y;
    return p;
  };
  function setze(C, k, teile) {
    B.setze(C[k], teile);
    markDirty(true);
  }
  // pot, pan, bowl or dish on its place, as full and as brown as it is
  function gefaess(C, voll, braun = 0) {
    const v = C.v,
      g = v.g,
      art = C.art,
      s = round(voll * 6) + ':' + round(braun * 6);
    if (C.topf && C.topf.userData.s === s) return;
    let T = [];
    if (art === 'topf')
      T = [
        {
          ding: 'kochtopf',
          o: Object.assign(
            { k: 1 },
            voll > 0.05
              ? {
                  c: mische(g, braun),
                  d: g.d || '#b9cac6',
                  stuecke:
                    g.art === 'pell'
                      ? ['#c9a25a', '#b98f4a']
                      : g.art === 'tee'
                        ? ['#4f8a38']
                        : (g.st || []).slice(0, 4),
                  voll: 0.03 + 0.05 * voll,
                }
              : {}
          ),
        },
      ];
    else if (art === 'pfanne') {
      T = [{ ding: 'pfanne', o: { k: 1 }, M: F.um.y(-0.5) }];
      if (voll > 0.05) {
        if (g.art === 'pfannkuchen')
          T.push({
            ding: 'gericht',
            o: { g: Object.assign({}, g, { name: '', art: 'pfannkuchen' }), rest: 1 },
            M: F.an(0, -0.002, 0),
          });
        else if (g.art === 'ei')
          T.push(
            { ding: 'schuessel', o: { k: 1 }, M: F.gross(0.001) },
            {
              ding: 'schnitze',
              o: { S: g.S.length ? g.S : ['erbse'], n: round(16 * voll), r: 0.09, y: 0.009, liegt: true, k: 2 },
            }
          );
        else
          T.push({
            ding: 'schnitze',
            o: {
              S: g.S,
              n: round(34 * voll),
              r: 0.1,
              y: 0.007,
              hauf: 0.012,
              braun: (round(braun * 6) / 6) * (g.braun || 0.45),
              liegt: true,
              k: 2,
            },
          });
      }
    } else if (art === 'form')
      T = [{ ding: 'ofenform', o: { k: 1, S: voll > 0.05 ? g.S : undefined, K: g.K, braun: round(braun * 4) / 10 } }];
    else if (art === 'kuchen') T = [{ ding: 'kuchen', o: { s: g.S[0], rest: 1 } }];
    else if (art === 'schale') {
      if (g.art === 'salat') T = [{ ding: 'gericht', o: { g, rest: voll } }];
      else
        T = [
          {
            ding: 'schuessel',
            o: Object.assign(
              { k: 1 },
              voll > 0.05
                ? {
                    c: g.art === 'brot' ? '#e6e3a4' : '#f4f0e5',
                    d: g.art === 'brot' ? '#b9c980' : g.c || '#ece4d2',
                    leer: 1 - voll,
                  }
                : {}
            ),
            M: F.gross(1.15),
          },
        ];
    }
    if (!C.topf) {
      C.topf = B.mesh(T, 'geschirr');
      C.topf.rotation.y = C.r;
      C.topf.position.copy(art === 'topf' || art === 'pfanne' ? herd(C) : auf(C, 0.02, 0, -0.01));
      C.g.add(C.topf);
    } else B.setze(C.topf, T);
    C.topf.userData.s = s;
    markDirty(true);
  }
  // from clear water to the colour of the soup
  const mische = (g, k) => {
    if (g.art === 'pell') return '#d9dccb';
    const a = F.lin('#d5dfd6'),
      b = F.lin(g.c || '#b98f48'),
      s = v => clamp(round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)), 0, 255);
    return (
      '#' +
      [0, 1, 2]
        .map(i =>
          s(a[i] + (b[i] - a[i]) * clamp(0.25 + 0.75 * k, 0, 1))
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    );
  };
  function ablauf(C) {
    const { K, v } = C,
      g = v.g,
      L = [],
      kalt = KALT.includes(g.art),
      kb = () =>
        G.korbDa()
          .position.clone()
          .add(_b.set(0, 0.24, 0)),
      ruhe = () => Q.ruhe('R'),
      // what one washes and cuts: the first three kinds
      W = [...new Set([...g.S, ...g.K])].filter(s => S[s]).slice(0, 3),
      ort = [C.b.x, -C.b.z],
      nass = () => (K.hahn ? K.W(K.hahn[0], K.hahn[1], K.hahn[2] - 0.13) : auf(C, 0, 0.12, -0.1));
    C.art = ['suppe', 'eintopf', 'kompott', 'pell', 'tee'].includes(g.art)
      ? 'topf'
      : ['pfanne', 'ei', 'pfannkuchen'].includes(g.art)
        ? 'pfanne'
        : g.art === 'ofen'
          ? 'form'
          : g.art === 'kuchen'
            ? 'kuchen'
            : 'schale';
    // ---- 1 wash: out of the basket, under the tap, onto the board ----
    W.forEach((s, i) => {
      const bund = S[s].bund,
        d = S[s].ding === 'moehre' ? 'moehre-kurz' : S[s].ding,
        m = F.MASS[d] || { r: 0.03, h: 0.05 },
        lang = m.liegt && m.l > 0.1,
        n = lang || bund || m.r > 0.05 ? 1 : 2,
        teil = [];
      for (let q = 0; q < n; q++)
        teil.push({
          ding: d,
          o: { k: i + q },
          M: bund
            ? F.reihe(F.um.x(PI / 2), F.an(0, -0.05, 0))
            : lang && !F.LIEGT_SCHON.has(d)
              ? F.reihe(F.um.z(PI / 2), F.an(0, -m.l / 2, 0))
              : F.reihe(F.an((q - (n - 1) / 2) * m.r * 1.7, -m.h * 0.6, 0), F.um.y(q * 2)),
        });
      const ziel = auf(C, -0.08 + i * 0.08, 0.05, -0.02);
      L.push(
        weg(C, {
          d: i ? 1.7 : 2.3,
          satz: i ? null : v.schritte[0],
          an: () => {
            if (!i) {
              G.ton('korb', 0.7);
              if (SFX.pick) SFX.pick();
            }
          },
          P: [
            [0, i ? () => auf(C, 0, 0.22, 0.1) : ruhe],
            [0.24, kb],
            [0.46, nass],
            [0.74, () => nass().add(_a.set(0.004, -0.006, 0.004))],
            [0.94, ziel],
            [1, () => ziel.clone().add(_a.set(0, 0.09, 0))],
          ],
          h: [0.24, 0.94],
          teil,
          blick: () => _b.copy(C.b).lerp(nass(), 0.4),
          nimmt: () => G.fuelle(),
          auch(k, dt, p) {
            const unter = k > 0.44 && k < 0.76;
            if (unter && (!C.w || !C.w.visible)) GGFEUER.klang('wasser', ort, 0.9);
            wasser(C, unter);
            if (unter) {
              // rubbed clean: small circles
              const w = k * 60;
              p.x += 0.008 * sin(w);
              p.z += 0.008 * cos(w);
              if (Math.random() < dt * 7) tropf(C, p);
            }
          },
          da() {
            const T = C.liegt || (C.liegt = []);
            for (const t of teil)
              T.push({
                ding: t.ding,
                o: t.o,
                M: F.reihe(F.an(-0.08 + i * 0.08, 0.004 + (lang || bund ? m.r : m.h * 0.6), -0.02), t.M),
              });
            setze(C, 'auf', T);
            G.ton('korb', 0.35);
          },
          aus: () => wasser(C, false),
        })
      );
    });
    // ---- 2 cut ----
    W.forEach((s, i) => L.push(schneide(C, s, i, W.length, i ? null : v.schritte[1])));
    // ---- 3 into the pot, the pan, the bowl, the oven ----
    if (C.art === 'topf' || C.art === 'pfanne') herdkueche(C, L, v);
    else if (C.art === 'form' || C.art === 'kuchen') ofen(C, L, v);
    else schale(C, L, v);
    void kalt;
    // ---- 4 serve ----
    anrichten(C, L, v);
    return L;
  }
  // drops that fall from what is washed: two or three at a time, gone at once
  const TROPF = [];
  function tropf(C, p) {
    let q = TROPF.find(t => t.t <= 0);
    if (!q) {
      if (TROPF.length > 5) return;
      q = { t: 0, m: B.mesh([{ ding: 'erbse', o: {}, M: F.gross(0.001) }], 'tropfen'), v: 0 };
      q.m.geometry.dispose();
      q.m.geometry = new THREE.IcosahedronGeometry(0.0032, 0);
      q.m.material = WASSER || q.m.material;
      q.m.castShadow = false;
      TROPF.push(q);
    }
    q.t = 0.3;
    q.v = -0.1;
    q.m.position.copy(p).add(_b.set((Math.random() - 0.5) * 0.05, -0.02, (Math.random() - 0.5) * 0.05));
    q.m.visible = true;
    if (q.m.parent !== scene) scene.add(q.m);
  }
  // the knife goes from the right to the left through what the other hand holds
  function schneide(C, s, i, n, satz) {
    const d = clamp(3.1 - i * 0.8, 1.5, 3.1),
      bund = S[s].bund,
      schl = bund ? 14 : 10,
      m = F.MASS[S[s].ding] || { r: 0.03, l: 0 },
      Lg = m.liegt && m.l > 0.1 ? min(0.2, m.l) : 0.1;
    let pp = -1,
      sch = -1;
    const zeig = p => {
      const q = round(p * 10) / 10;
      if (q === pp) return;
      pp = q;
      // (mirrored: the whole part under the left hand, the slices fall to the right)
      setze(C, 'auf', [{ ding: 'zerlegt', o: { s, p: q, k: i }, M: F.um.y(PI) }]);
    };
    return {
      d,
      an() {
        if (satz) PLAY.think(satz, 3600);
        C.liegt = null;
        if (!C.messer) {
          C.messer = B.mesh([{ ding: 'kochmesser', o: {} }], 'messer');
          C.g.add(C.messer);
        }
        C.messer.visible = true;
        zeig(0);
      },
      lauf(k, dt) {
        const p = clamp((k - 0.1) / 0.8, 0, 1),
          x = Lg / 2 - p * Lg,
          takt = p * schl,
          hub = p > 0 && p < 1 ? pow2(abs(cos(takt * PI))) : 0.6;
        zeig(p);
        if (p > 0 && p < 1 && floor(takt) !== sch) {
          sch = floor(takt);
          G.ton('hack', 0.75);
        }
        // the blade a little across and leaning over the slices: so one sees its side
        const h = auf(C, x + 0.05, 0.046 + 0.045 * hub, 0.125);
        greif(C, 'R', h, 'grip');
        C.messer.position.copy(h);
        C.messer.rotation.set(0, C.r + 0.34, 0);
        C.messer.rotateX(-0.06 - 0.24 * hub);
        C.messer.rotateZ(-0.42);
        // the other hand steadies the rest, its fingers behind the blade
        greif(C, 'L', auf(C, max(-0.13, x - 0.075), 0.045 + m.r * 0.8, 0.012), 'relax');
        schau(C, C.b, dt, 0.06);
      },
      aus() {
        if (C.messer) C.messer.visible = false;
        // what is cut lies together behind
        const T = C.haufen || (C.haufen = []);
        T.push(
          bund
            ? {
                ding: 'zerlegt',
                o: { s, p: 1, k: i },
                M: F.reihe(F.an(-0.1 + i * 0.1, 0, -0.06), F.gross(0.6, 0.8, 0.6)),
              }
            : {
                ding: 'schnitze',
                o: { S: [s], n: 12, r: 0.038, hauf: 0.016, k: i },
                M: F.an(-0.11 + i * (n > 2 ? 0.1 : 0.14), 0, -0.05),
              }
        );
        setze(C, 'fertig', T);
        setze(C, 'auf', []);
      },
    };
  }
  const pow2 = x => x * x;
  // a handful from the board to the pot: twice
  function hinein(C, L, ziel, blick, satz, kl) {
    const T = C.v.g.S.length ? C.v.g.S : C.v.g.K;
    for (let i = 0; i < 2; i++)
      L.push(
        weg(C, {
          d: 1.05,
          satz: i ? null : satz,
          P: [
            [0, i ? () => ziel().add(_a.set(0, 0.06, 0)) : () => auf(C, 0.05, 0.12, 0.08)],
            [0.3, () => auf(C, -0.03 + i * 0.05, 0.045, -0.04)],
            [0.78, ziel],
            [1, () => ziel().add(_a.set(0, 0.06, 0))],
          ],
          h: [0.3, 0.8],
          teil: [
            {
              ding: 'schnitze',
              o: {
                S: T.filter(s => !S[s].bund).length ? T.filter(s => !S[s].bund) : ['erbse'],
                n: 9,
                r: 0.03,
                hauf: 0.014,
                k: i,
              },
              M: F.an(0, -0.03, 0),
            },
          ],
          blick,
          nimmt: () => {
            if (i) setze(C, 'fertig', (C.haufen || []).slice(3));
            else if (C.haufen)
              setze(
                C,
                'fertig',
                C.haufen.map((t, q) =>
                  q % 2 ? t : Object.assign({}, t, { M: F.reihe(t.M, F.gross(0.75, 0.6, 0.75)) })
                )
              );
          },
          da: () => {
            gefaess(C, (i + 1) / 2, 0);
            kl(i);
          },
        })
      );
  }
  function herdkueche(C, L, v) {
    const g = v.g,
      topf = C.art === 'topf',
      ort = () => {
        const p = herd(C);
        return [p.x, -p.z];
      },
      ueber = () => herd(C, topf ? 0.17 : 0.1);
    L.push({
      d: 0.55,
      an: () => {
        gefaess(C, topf ? 0.12 : 0, 0);
        flamme(C, true);
        if (SFX.click) SFX.click();
        klapp();
      },
      lauf: (k, dt) => schau(C, () => _b.copy(C.b).lerp(herd(C, 0.05), 0.55 + 0.45 * k), dt),
    });
    hinein(
      C,
      L,
      ueber,
      () => _b.copy(C.b).lerp(herd(C, 0.05), 0.72),
      v.schritte[2],
      () => {
        GGFEUER.klang('zischen', ort(), 0.8);
        if (topf) GGFEUER.klang('wasser', ort(), 0.3);
        Q.dampfe(ueber(), 2);
      }
    );
    const dauer = clamp(3.4 + v.min * 0.06, 3.6, 5.2);
    let nd = 0,
      nk = 0;
    L.push({
      d: dauer,
      an: () => gefaess(C, 1, 0),
      lauf(k, dt) {
        nd -= dt;
        nk -= dt;
        if (nd <= 0) {
          nd = topf ? 0.24 : 0.34;
          Q.dampfe(ueber(), 1, topf ? 1.05 : 0.8);
        }
        if (nk <= 0) {
          nk = topf ? 1.9 : 1.3;
          GGFEUER.klang(topf ? 'wasser' : 'zischen', ort(), topf ? 0.8 : 0.9);
        }
        gefaess(C, 1, k);
        if (topf) {
          const w = k * dauer * 3,
            c = herd(C, 0.085);
          Q.ruehre(v3(c.x + cos(w) * 0.05, c.y, c.z + sin(w) * 0.05));
          lehne(C, herd(C, 0.24));
        } else {
          // the pan gets a shake now and then, its handle in the hand
          const r = abs(sin(k * 8)) > 0.8 ? 0.012 * sin(k * 240) : 0,
            h = herd(C);
          C.topf.position.copy(h).addScaledVector(C.re, r);
          // the handle: 38 cm out, turned towards the cook
          const a = C.r - 0.5;
          greif(C, 'R', v3(h.x + cos(a) * 0.3 + r, h.y + 0.085, h.z - sin(a) * 0.3), 'grip');
        }
        schau(C, () => herd(C, 0.04), dt);
      },
      aus() {
        Q.ruehre(null);
        flamme(C, false);
        vergeht(v.min);
        gefaess(C, 1, 1);
      },
    });
  }
  // cold things: a bowl on the board, stirred, the best on top
  function schale(C, L, v) {
    const g = v.g;
    if (g.art === 'roh' || g.art === 'strauss') return;
    const mitte = () => auf(C, 0.02, 0.06, -0.01);
    L.push({
      d: 0.45,
      an: () => {
        PLAY.think(v.schritte[2], 3600);
        gefaess(C, g.art === 'salat' ? 0.3 : 0.75, 0);
        klapp();
      },
      lauf: (k, dt) => schau(C, C.b, dt),
    });
    L.push({
      d: g.art === 'salat' ? 2.4 : 2.1,
      an: () => setze(C, 'fertig', []),
      lauf(k, dt) {
        const w = k * 15,
          c = mitte();
        Q.ruehre(
          v3(c.x + cos(w) * 0.035, c.y + (g.art === 'salat' ? 0.03 + 0.02 * abs(sin(w)) : -0.02), c.z + sin(w) * 0.035)
        );
        if (g.art === 'salat') gefaess(C, 0.35 + 0.65 * k, 0);
        if (Math.random() < dt * 2.2) G.ton(g.art === 'salat' ? 'laub' : 'korb', 0.4);
        greif(C, 'L', auf(C, -0.12, 0.05, 0.02), 'relax');
        schau(C, C.b, dt, 0.05);
      },
      aus: () => Q.ruehre(null),
    });
  }
  // into the oven, the time flies, out again steaming
  function ofen(C, L, v) {
    const K = C.K,
      tuer = () => K.W(...K.ofen),
      v0 = () => auf(C, 0.02, 0, -0.01);
    let glut = null;
    L.push({
      d: 0.8,
      an: () => {
        PLAY.think(v.schritte[2], 3800);
        gefaess(C, 1, 0);
        setze(C, 'fertig', []);
        klapp();
      },
      lauf: (k, dt) => schau(C, C.b, dt, 0.05),
    });
    const trage = (a, b, vor, nach) => ({
      d: 1.15,
      an: vor,
      lauf(k, dt) {
        const e = glatt(k);
        C.topf.position.lerpVectors(a(), b(), e);
        C.topf.position.y += sin(e * PI) * 0.1;
        for (const s of [-1, 1])
          greif(
            C,
            s > 0 ? 'R' : 'L',
            C.topf.position
              .clone()
              .addScaledVector(C.re, s * 0.15)
              .add(_a.set(0, 0.035, 0)),
            'grip'
          );
        schau(C, () => C.topf.position, dt);
      },
      aus: nach,
    });
    const innen = () => tuer().addScaledVector(C.zu, 0.12);
    L.push(
      trage(
        v0,
        innen,
        () => {},
        () => {
          if (C.topf) C.topf.visible = false;
          G.ton('korb', 0.8);
          if (SFX.click) SFX.click();
          glut = scheibe(C, tuer());
        }
      )
    );
    L.push({
      d: 2.6,
      lauf(k, dt) {
        if (glut) glut.material.opacity = 0.75 + 0.2 * sin(k * 9);
        if (Math.random() < dt * 1.2) Q.dampfe(tuer().add(_a.set(0, 0.45, 0)), 1, 0.6);
        // (the clock runs while one waits: the light in the window goes on)
        schau(C, () => tuer().add(_a.set(0, 0.12, 0)), dt);
      },
      aus() {
        vergeht(v.min);
        if (glut) glut.removeFromParent();
        gefaess(C, 1, 1);
        if (C.topf) C.topf.visible = true;
      },
    });
    L.push(
      trage(
        innen,
        v0,
        () => GGFEUER.klang('zischen', [C.b.x, -C.b.z], 0.6),
        () => {
          if (C.topf) C.topf.position.copy(v0());
          klapp();
          Q.dampfe(v0().add(_a.set(0, 0.08, 0)), 3, 1);
        }
      )
    );
  }
  // the oven's pane aglow
  let GLUT = null;
  function scheibe(C, p) {
    if (!GLUT)
      GLUT = new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.8, depthWrite: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.24), GLUT);
    m.position.copy(p).addScaledVector(C.zu, 0.012);
    m.rotation.y = C.r;
    m.renderOrder = 3;
    m.name = 'ernte:ofenglut';
    C.g.add(m);
    markDirty(true);
    return m;
  }
  // gas: a ring of small blue flames; an electric plate: a dull red ring
  let FL = null;
  function flamme(C, an) {
    if (!an) {
      if (C.fl) C.fl.removeFromParent();
      C.fl = null;
      return;
    }
    if (C.fl) return;
    if (!FL)
      FL = {
        gas: new THREE.MeshBasicMaterial({ color: 0x5f8dff, transparent: true, opacity: 0.75, depthWrite: false }),
        rot: new THREE.MeshBasicMaterial({ color: 0xff5a22, transparent: true, opacity: 0.55, depthWrite: false }),
      };
    let g;
    if (C.K.gas) {
      const T = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 2 * PI,
          x = cos(a) * 0.062,
          z = sin(a) * 0.062,
          t = 0.006;
        T.push(x - z * 0.09, 0, z + x * 0.09, x + z * 0.09, 0, z - x * 0.09, x * 1.35, 0.021, z * 1.35);
        T.push(x + z * 0.09, 0, z - x * 0.09, x - z * 0.09, 0, z + x * 0.09, x * 1.35, 0.021, z * 1.35);
        void t;
      }
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(T, 3));
    } else g = new THREE.RingGeometry(0.1, 0.122, 34).rotateX(-PI / 2);
    C.fl = new THREE.Mesh(g, C.K.gas ? FL.gas : FL.rot);
    C.fl.position.copy(herd(C, C.K.gas ? -0.022 : 0.0012));
    C.fl.renderOrder = 3;
    C.fl.name = 'ernte:flamme';
    C.g.add(C.fl);
    markDirty(true);
  }
  // ---- the plate: set down, filled in three goes, a little green on top ----
  function anrichten(C, L, v) {
    const g = v.g,
      von = () => (C.art === 'topf' || C.art === 'pfanne' ? herd(C, 0.14) : auf(C, 0.16, 0.12, -0.06)),
      ganz = ['kuchen', 'salat'].includes(g.art),
      tel = r => {
        const o = { g, rest: round(r * 8) / 8 };
        if (!C.tel) {
          C.tel = B.mesh([{ ding: 'gericht', o }], 'anrichten');
          C.tel.position.copy(C.b);
          C.tel.rotation.y = C.r;
          C.g.add(C.tel);
        } else B.setze(C.tel, [{ ding: 'gericht', o }]);
        markDirty(true);
      },
      teller = () => auf(C, 0, 0.05, 0),
      // (the spoon reaches a hand's length beyond the hand)
      griff = p => p.addScaledVector(C.zu, 0.13),
      // what goes over on the big spoon: a few pieces of it, a ladleful
      stueck = g.S.filter(s => S[s] && !S[s].bund),
      loeffel = [
        { ding: 'loeffel', o: {}, M: F.reihe(F.an(0, 0.006, -0.05), F.um.y(PI), F.um.x(0.1), F.gross(1.6)) },
        ...(stueck.length && g.art !== 'brot' && g.art !== 'quark'
          ? [
              {
                ding: 'schnitze',
                o: { S: stueck, n: 6, r: 0.017, hauf: 0.01, braun: v.warm ? 0.3 : 0, k: 3 },
                M: F.an(0, -0.004, -0.158),
              },
            ]
          : []),
      ];
    if (ganz) {
      L.push({
        d: 1,
        an: () => {
          PLAY.think(v.schritte[3], 3600);
          if (C.topf) C.topf.visible = false;
          tel(1);
        },
        lauf(k, dt) {
          const w = k * 12;
          greif(C, 'R', auf(C, 0.05 * sin(w), 0.2, 0.05 * cos(w)), 'grip');
          schau(C, C.b, dt, 0.16);
        },
      });
    } else {
      L.push({
        d: 0.5,
        an: () => {
          PLAY.think(v.schritte[3], 3800);
          if (C.art === 'schale' || C.art === 'form') {
            // the bowl moves aside, the plate takes its place
            if (C.topf) C.topf.position.copy(auf(C, 0.27, 0, -0.08));
          }
          setze(C, 'auf', []);
          setze(C, 'fertig', []);
          tel(0);
          klapp();
        },
        lauf: (k, dt) => schau(C, C.b, dt),
      });
      for (let i = 0; i < 3; i++)
        L.push(
          weg(C, {
            d: 0.85,
            P: [
              [0, i ? () => griff(teller()) : ruheR],
              [0.36, () => griff(von())],
              [0.82, () => griff(teller())],
              [1, () => griff(teller()).add(_a.set(0, 0.05, 0))],
            ],
            h: [0.34, 0.84],
            teil: loeffel,
            blick: () => _b.copy(C.b).lerp(von(), 0.25),
            nimmt: () => GGFEUER.klang('wasser', [C.b.x, -C.b.z], C.art === 'topf' ? 0.25 : 0.05),
            da: () => {
              tel([0.36, 0.7, 1][i]);
              if (C.art === 'topf') gefaess(C, 1 - 0.18 * (i + 1), 1);
              if (v.warm) Q.dampfe(teller(), 1, 0.7);
              G.ton('korb', 0.3);
            },
          })
        );
    }
    // a last look, close by
    L.push({
      d: 1.3,
      lauf(k, dt) {
        if (k < 0.55) greif(C, 'R', auf(C, 0.03 * sin(k * 40), 0.13 + 0.02 * sin(k * 24), 0.03 * cos(k * 33)), 'grip');
        if (v.warm && Math.random() < dt * 4) Q.dampfe(teller(), 1, 0.6);
        schau(C, C.b, dt, 0.3);
      },
    });
  }
  const ruheR = () => Q.ruhe('R');
  const klapp = () => G.ton('geschirr', 0.8);
  // minutes pass while it cooks
  function vergeht(m) {
    CLOCK.t += m;
    if (CLOCK.ui) CLOCK.ui();
  }
  // ---- done: the plate stands there to be taken, there is more in the pot ----
  function fertig(C) {
    const { K, v } = C;
    U.C = null;
    flamme(C, false);
    Q.ruehre(null);
    for (const k of ['tel', 'auf', 'fertig', 'messer', 'w'])
      if (C[k]) {
        C[k].removeFromParent();
        if (C[k].geometry) C[k].geometry.dispose();
        C[k] = null;
      }
    if (C.topf && ['kuchen', 'schale'].includes(C.art) && ['kuchen', 'salat'].includes(v.g.art)) {
      C.topf.removeFromParent();
      C.topf = null;
    }
    const mehr = !['kuchen', 'salat', 'tee', 'roh', 'strauss'].includes(v.g.art);
    U.nach = { K, C, g: v.g, n: mehr ? 1 : 0, warm: v.warm };
    if (mehr && C.topf) {
      C.topf.visible = true;
      if (C.art === 'schale' || C.art === 'form') C.topf.position.copy(auf(C, 0.27, 0, -0.08));
      gefaess(C, 0.5, 1);
    }
    U.nach.teller = GGKORB.teller(v.g, {
      x: C.b.x,
      y: -C.b.z,
      z: C.b.y,
      a: C.r,
      art: 'kueche',
      heiss: v.warm ? 90 : 0,
    });
    G.fuelle();
    G.speichere();
    G.neu();
    PLAY.think(v.name + '. ' + (v.wort || ''), 4600);
    KERN.emit('ernte:gekocht', { id: v.g.art, name: v.name, glaeser: 0 });
    markDirty(true);
  }
  // a second plate from what is left – for someone else
  function nachschlag() {
    const N = U.nach;
    if (!N || !N.n || KU.SP.L) return false;
    N.n = 0;
    GGKORB.teller(N.g, { x: N.C.b.x, y: -N.C.b.z, z: N.C.b.y, a: N.C.r, art: 'kueche', heiss: N.warm ? 80 : 0 });
    if (N.C.topf) {
      N.C.topf.removeFromParent();
      N.C.topf = null;
    }
    klapp();
    if (N.warm) Q.dampfe(N.C.b.clone().add(_a.set(0, 0.06, 0)), 2, 0.7);
    PLAY.think('Und noch ein Teller – allein essen kann jeder.', 3200);
    return true;
  }
  // board and pot go once one has gone, or cooks again
  function raeume() {
    const N = U.nach;
    if (!N) return;
    U.nach = null;
    if (N.K.leer) N.K.leer(false);
    N.C.g.traverse(o => o.isMesh && o.geometry && o.geometry.dispose());
    N.C.g.removeFromParent();
    // (a plate that still stands on the board comes down to the worktop)
    for (const t of GGKORB.L)
      if (t.art === 'kueche' && !t.hand && hypot(t.x - N.C.b.x, t.y + N.C.b.z) < 0.2) {
        t.z = N.K.lokal ? hoehe(N.K, N.K.z) : N.K.z;
        t.art = 'platte';
        GGKORB.male(t);
      }
    markDirty(true);
  }
  // ---------------- every frame ----------------
  let uhr = 0;
  // (the basket was just set down: look at once)
  KERN.on('ernte:abgestellt', () => (U.t = uhr = 0));
  KERN.tick(dt => {
    for (const q of TROPF)
      if (q.t > 0) {
        q.t -= dt;
        q.v -= 9.8 * dt;
        q.m.position.y += q.v * dt;
        if (q.t <= 0) q.m.visible = false;
        markDirty();
      }
    if (U.zeigt) taste();
    uhr -= dt;
    if (uhr > 0) return;
    uhr = 0.22;
    if (P.mode !== 'walk') {
      if (U.zeigt) zeige(false);
      return;
    }
    // where kitchens are: looked up once a second while the basket stands somewhere near
    U.t -= 0.22;
    if (U.t <= 0) {
      U.t = 1;
      const o = G.U.steht;
      WAHL = o && hypot(o.x - P.x, o.y - P.y) < 4 ? safe(kuechen, []) : [];
    }
    U.K = frei() ? suche() : null;
    const N = U.nach;
    if (N && !KU.SP.L && !bei(N.K) && !GGKORB.S.zug) {
      const p = N.C.b;
      if (hypot(p.x - P.x, -p.z - P.y) > 3.4) raeume();
    }
    const an = !!U.K && !(N && N.n && platzBesetzt(N)) && vorschlaege().length > 0 && !platzBesetzt(U.nach);
    if (an || U.zeigt) zeige(an);
    // (nothing to make of it: said once)
    if (U.K && !an && G.Z.korb.length && !U.L.length && U.gesagt !== U.sig) {
      U.gesagt = U.sig;
      PLAY.think('Daraus allein wird noch nichts. Etwas Gemüse, Obst oder Kräuter dazu?', 3600);
    }
  }, 'gg/gg_kochen');
  // the finished plate still stands on the board: first that is carried off
  const platzBesetzt = N =>
    !!N && GGKORB.L.some(t => t.art === 'kueche' && !t.hand && hypot(t.x - N.C.b.x, t.y + N.C.b.z) < 0.2);
  return {
    U,
    kuechen,
    vorschlaege,
    koche,
    nachschlag,
    raeume,
    kueche: () => U.K,
    schau: () => {
      WAHL = safe(kuechen, []);
      U.K = frei() ? suche() : null;
      return U.K;
    },
    // (tests) one stands before the kitchen whose name begins so, the basket beside its board
    vor(id) {
      if (id === 'bungalow') {
        const w = Q.imHaus(1.36, 1.28, 0.14);
        [P.x, P.y, P.feet] = [w.x, -w.z, 0.14];
      } else if (id === 'wagen' && CV.anchor) {
        const w = CV.anchor.localToWorld(v3(-0.1, CV.zf, 0.1));
        [P.x, P.y, P.feet] = [w.x, -w.z, w.y];
      }
      const K = kuechen().find(k => k.id.startsWith(id));
      if (!K) return '';
      const p = K.W(...K.ich, 0);
      Object.assign(P, { x: p.x, y: -p.z, feet: K.boden, yaw: K.H - 14, pitch: -42 });
      G.U.trage = true;
      GGABLAGE.vergiss();
      GGKORB.ab(true);
      P.yaw = K.H;
      return K.id;
    },
    zustand: () => ({
      kueche: U.K ? U.K.id : '',
      kuechen: WAHL.map(k => k.id),
      zeigt: U.zeigt,
      vorschlaege: U.L.map(v => v.name),
      kocht: U.C ? U.C.v.name : '',
      nach: U.nach ? { n: U.nach.n, name: U.nach.g.name } : null,
      n: U.n,
    }),
  };
})();
window.GGKOCHEN = GGKOCHEN;
