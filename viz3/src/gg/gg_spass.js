// ===================== natur-spass 4: using the funny things (GGSPASS) – what they share =====================
// Falko, 22.12.2026: „lustige Features, verrückte Sachen, die gebaut werden können“; fun is „ansehen, begehen, ausprobieren“. gb_spass.js builds
// them from real parts, gb_spass_rein.js knows their physics; here they come alive: near a thing the action button (E) offers what one can do
// with it, Esc or Q ends it. What moves is a mesh of its own in the planned thing's group (material key 'sp:<name>:<material>'); it is only
// moved, never built anew, and goes back into the batches when the thing rests. Nothing runs while nobody uses anything.
//   GGSPASS.art(name, { melde(X) → [actions], weg(X), nah(X) every 0,3 s })     a kind of thing registers (gg_spass_seil.js, gg_spass_wurf.js, …)
//   X = { id, L (GB3D.LIVE), sp (B.spass), z: its state, … }: .welt(lx, ly) site point · .hoch(lz) height · .teile(name) its moving meshes ·
//     .dreh(name, von, nach, winkel, achse) turned about a point and set down at another · .laeuft(fn | null) called every frame while it moves
//   GGSPASS.nutze({ X, ende, taste, tick })   the one use going on – Esc ends it · GGSPASS.schluss()
//   GGSPASS.arme(l, r, g)   both hands of the figure at two points of the world (null: that arm as it is), until arme(null); g: how they hold –
//     { l, r: the direction each thumb points along what is held, zu: how far the fingers close 0 … 1, vor: how much the hand reaches forward, ell: where the elbow goes,
//       ball: { r, setze(p) } what lies in the hand instead: told every frame where its middle is, beuge: bent forward (rad) }
//   GGSPASS.neige({ p, phi, knie, ruecken })   the seated figure swings: its hips at the point p, leaning back by phi (rad), lower legs
//     stretched by knie, back bent by ruecken – until neige(null)
import * as THREE from 'three';
import { scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { MOTION } from '../render/render.js';
import { PLAY } from '../game/play.js';
import { P } from '../game/walkable.js';
import { HUD } from '../game/hud.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GB3D } from '../gbau/gb_3d.js';
export const GGSPASS = (() => {
  const ARTEN = new Map(),
    DA = new Map(), // id → X
    LAUF = new Map(), // X → what it does every frame while something moves
    S = { acts: 0, nutzt: null, genutzt: 0 };
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg/gg_spass', e);
      return d;
    }
  };
  // in the workplace on foot gg/gg_griff.js takes planned things up with E (prio 2): standing at a use, the use comes first
  const vorGriff = () => (window.GGGRIFF && GGGRIFF.an && !(GGGRIFF.armiert && GGGRIFF.armiert()) ? 3 : 0);
  const lebt = id => {
    const L = GB3D.LIVE.get(id);
    return L && L.B && L.B.spass && L.group.visible ? L : null;
  };
  const _m = new THREE.Matrix4(),
    _t = new THREE.Matrix4(),
    EINS = new THREE.Matrix4();
  class Ding {
    constructor(id, L) {
      this.id = id;
      this.L = L;
      this.sp = L.B.spass;
      this.sig = sigOf(L);
      this.acts = [];
      this.z = {};
      this.krumm = new Map(); // mesh → { g0 its shared geometry, g a copy of its own while it bends, b its vertices as built }
    }
    welt(lx, ly) {
      return GB3D.toSite(this.L.r, lx, ly);
    }
    hoch(lz = 0) {
      return this.L.gz + lz;
    }
    // the compass direction of the thing's own x axis (+90: its y axis lies 90° to the left of it)
    get az() {
      return this.L.it.az;
    }
    teile(name) {
      const k = 'sp:' + name + ':';
      return this.L.group.children.filter(c => c.userData.sp && c.userData.sp.startsWith(k));
    }
    // three's frame of the group: x, up, −y. von, nach: [x, y, z] of the thing; achse 'x' (in the plane y–z, from +y up) or 'y' (x–z, from +x up)
    dreh(name, von, nach, winkel, achse = 'x', skala = 1) {
      const M = this.teile(name);
      if (!M.length) return;
      _m.makeTranslation(-von[0], -von[2], von[1]);
      if (skala !== 1) _m.premultiply(_t.makeScale(skala, skala, skala));
      if (winkel)
        _m.premultiply(
          achse === 'x' ? _t.makeRotationX(winkel) : achse === 'z' ? _t.makeRotationY(winkel) : _t.makeRotationZ(winkel)
        );
      _m.premultiply(_t.makeTranslation(nach[0], nach[2], -nach[1]));
      for (const m of M) {
        m.matrixAutoUpdate = false;
        m.matrix.copy(_m);
        m.matrixWorldNeedsUpdate = true;
      }
    }
    zurueck(name) {
      for (const m of this.teile(name)) {
        m.matrixAutoUpdate = false;
        m.matrix.copy(EINS);
        m.matrixWorldNeedsUpdate = true;
      }
    }
    // every vertex of the meshes of a name moved: f(x, y, z of the thing, out [x, y, z], mesh) – from where it was built. (Two equal things share
    // their geometry – gb_3d.js –: what bends has a copy of its own until it is straight again)
    biege(name, f) {
      const o = [0, 0, 0];
      for (const m of this.teile(name)) {
        let k = this.krumm.get(m);
        if (!k) {
          const g0 = m.geometry,
            g = g0.clone();
          m.geometry = g;
          this.krumm.set(m, (k = { g0, g, b: g0.attributes.position.array }));
        }
        const p = k.g.attributes.position,
          b = k.b;
        for (let i = 0; i < p.count; i++) {
          f(b[i * 3], -b[i * 3 + 2], b[i * 3 + 1], o, m);
          p.setXYZ(i, o[0], o[2], -o[1]);
        }
        p.needsUpdate = true;
      }
    }
    gerade(name) {
      for (const m of name ? this.teile(name) : [...this.krumm.keys()]) {
        const k = this.krumm.get(m);
        if (!k) continue;
        if (m.geometry === k.g) m.geometry = k.g0;
        k.g.dispose();
        this.krumm.delete(m);
      }
    }
    // while something of it moves: its meshes on their own (no batch written every frame), no stale shadow of the moving parts on the grass
    laeuft(fn) {
      const war = LAUF.has(this);
      if (fn) {
        LAUF.set(this, fn);
        if (!war) {
          if (window.GBBUENDEL) window.GBBUENDEL.zieht(this.id);
          this.schatten(false);
          markDirty(true);
        }
      } else if (war) {
        LAUF.delete(this);
        this.schatten(true);
        if (window.GBBUENDEL) window.GBBUENDEL.steht(this.id);
        markDirty(true);
      }
    }
    schatten(v) {
      for (const c of this.L.group.children)
        if (c.userData.sp) {
          if (c.userData.wirft === undefined) c.userData.wirft = c.castShadow;
          c.castShadow = v && c.userData.wirft;
        }
    }
  }
  const sigOf = L => [L.key, L.it.x, L.it.y, L.it.az, L.gz].join('|');
  // ---------------- one use at a time ----------------
  let N = null; // { X, ende(), taste(k, an) → handled, tick(dt) }
  function taste(e) {
    if (!N) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement && document.activeElement.tagName)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      return void schluss();
    }
    if (N.taste && safe(() => N.taste(e.key.toLowerCase(), e.type === 'keydown', e), false)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }
  // the first Esc on foot lets go of the captured mouse and no key arrives: that ends the use too (and no menu comes up for it)
  function maus() {
    if (!N || document.pointerLockElement || !document.hasFocus()) return;
    schluss();
    if (HUD.open && HUD.setMenu) HUD.setMenu(false);
  }
  function nutze(o) {
    if (N) schluss();
    N = o;
    S.nutzt = o.X.sp.art;
    S.genutzt++;
    window.addEventListener('keydown', taste, true);
    window.addEventListener('keyup', taste, true);
    document.addEventListener('pointerlockchange', maus);
    // the game's own button says what E does now – and nothing else near by offers itself meanwhile
    if (o.tat)
      KERN.act({
        id: 'spass:tat',
        r: 9,
        prio: 50,
        gest3: null,
        pos: () => [P.x, P.y, P.feet + 1],
        label: () => (N === o && !PLAY.seat ? o.tat() : null),
        run: () => N === o && o.taste && o.taste('e', true, {}),
      });
    KERN.emit('spass:nutzt', { id: o.X.id, art: o.X.sp.art });
    return o;
  }
  function schluss() {
    const o = N;
    if (!o) return false;
    N = null;
    S.nutzt = null;
    window.removeEventListener('keydown', taste, true);
    window.removeEventListener('keyup', taste, true);
    document.removeEventListener('pointerlockchange', maus);
    KERN.unact('spass:tat');
    if (window.GG && window.GG.on) safe(() => window.GG.hinweis(null));
    safe(() => o.ende && o.ende());
    ARM.an = false;
    neige(null);
    KERN.emit('spass:ende', { id: o.X.id, art: o.X.sp.art });
    markDirty();
    return true;
  }
  // one line of help while one uses a thing: in the workplace its hint line, else a thought
  function hinweis(t) {
    const s = t ? String(t).replace(/<[^>]+>/g, '') : null; // (the workplace's line is plain text)
    if (window.GG && window.GG.on) safe(() => window.GG.hinweis(s));
    else if (s) PLAY.think(s, 5200);
  }
  const denke = (t, ms) => PLAY.think && PLAY.think(t, ms);
  // ---------------- the things standing ----------------
  function melde(id, L) {
    const X = new Ding(id, L),
      A = ARTEN.get(X.sp.art);
    DA.set(id, X);
    if (!A) return;
    X.A = A;
    const acts = safe(() => A.melde(X), []) || [];
    acts.forEach((a, k) => {
      const aid = 'spass:' + id + ':' + k,
        lbl = a.label,
        b = Object.assign({ gest3: null }, a, {
          id: aid,
          label: () => (DA.get(id) !== X || !lebt(id) || PLAY.seat || N ? null : lbl()),
        });
      const pr = a.prio || 0;
      Object.defineProperty(b, 'prio', { get: () => pr + vorGriff(), enumerable: true, configurable: true });
      KERN.act(b);
      X.acts.push(aid);
    });
  }
  function weg(id) {
    const X = DA.get(id);
    if (!X) return;
    if (N && N.X === X) schluss();
    for (const a of X.acts) KERN.unact(a);
    if (LAUF.has(X)) LAUF.delete(X);
    if (X.A && X.A.weg) safe(() => X.A.weg(X));
    X.gerade();
    DA.delete(id);
  }
  let acc = 0;
  KERN.tick(dt => {
    acc += dt;
    if (acc >= 0.3) {
      acc = 0;
      for (const id of [...DA.keys()]) {
        const L = lebt(id),
          X = DA.get(id);
        // (dragged or rebuilt: registered anew)
        if (!L || L !== X.L || sigOf(L) !== X.sig) weg(id);
      }
      for (const [id, L] of GB3D.LIVE) if (L.B.spass && !DA.has(id) && lebt(id)) melde(id, L);
      for (const X of DA.values()) if (X.A && X.A.nah) safe(() => X.A.nah(X));
      S.acts = [...DA.values()].reduce((s, X) => s + X.acts.length, 0);
    }
    if (N && N.tick) safe(() => N.tick(dt));
    if (LAUF.size) {
      for (const [X, f] of [...LAUF]) safe(() => f(dt));
      markDirty();
      if (N) MOTION.lastMove = performance.now(); // while one uses it: quick smooth pictures
    }
  }, 'gg/gg_spass');
  // ---------------- the figure's hands ----------------
  const ARM = {
      an: false,
      l: false,
      r: false,
      L: new THREE.Vector3(),
      R: new THREE.Vector3(),
      dl: null,
      dr: null,
      zu: 0,
      vor: 0,
      ell: null,
      ball: null,
      beuge: 0,
    },
    KIPP = { an: false, p: new THREE.Vector3(), phi: 0, knie: 0, ruecken: 0 };
  function arme(l, r, g = null) {
    ARM.l = !!l;
    ARM.r = !!r;
    ARM.an = ARM.l || ARM.r;
    ARM.zu = g ? (g.zu === undefined ? 1 : g.zu) : 0;
    ARM.vor = (g && g.vor) || 0;
    ARM.ell = (g && g.ell) || null;
    ARM.ball = (g && g.ball) || null;
    ARM.beuge = (g && g.beuge) || 0;
    ARM.dl = g && g.l ? V(...g.l).normalize() : null;
    ARM.dr = g && g.r ? V(...g.r).normalize() : null;
    if (l) ARM.L.copy(V(l[0], l[1], l[2]));
    if (r) ARM.R.copy(V(r[0], r[1], r[2]));
  }
  function neige(o) {
    if (!o) {
      const F = window.AVATAR && window.AVATAR.fig;
      if (KIPP.an && F && F.g) F.g.rotation.x = 0;
      KIPP.an = false;
      return;
    }
    KIPP.an = true;
    KIPP.p.copy(V(o.p[0], o.p[1], o.p[2]));
    KIPP.phi = o.phi || 0;
    KIPP.knie = o.knie || 0;
    KIPP.ruecken = o.ruecken || 0;
  }
  // a bone turned about a direction of the world
  function drehe(F, bone, achse, w) {
    if (!bone || !w) return;
    if (!F.sv.has(bone)) F.sv.set(bone, bone.quaternion.clone());
    _q.setFromAxisAngle(achse, w);
    bone.getWorldQuaternion(_w);
    _w.premultiply(_q);
    bone.parent.getWorldQuaternion(_x).invert();
    bone.quaternion.copy(_x.multiply(_w));
    bone.updateMatrixWorld(true);
  }
  // the lowest bone of the back that does not carry the legs too (in some skeletons they hang on it)
  function rumpf(F) {
    const B = F.B;
    for (const b of [B.Spine, B.Spine1, B.Spine2]) {
      let p = b && B.LeftUpLeg;
      while (p && p !== b) p = p.parent;
      if (b && !p) return b;
    }
    return null;
  }
  // the figure sits upright over its feet (game/avatar.js); on something that swings it turns about its hips
  function kippe(F) {
    F.g.rotation.order = 'YXZ';
    F.g.rotation.x = KIPP.phi;
    F.g.updateMatrixWorld(true);
    const h = F.B.Hips && F.B.Hips.getWorldPosition(_p);
    if (h) {
      F.g.position.add(_a.copy(KIPP.p).sub(h));
      F.g.updateMatrixWorld(true);
    }
    F.g.getWorldQuaternion(_x);
    const quer = new THREE.Vector3(1, 0, 0).applyQuaternion(_x);
    drehe(F, rumpf(F), quer, KIPP.ruecken);
    drehe(F, F.B.LeftLeg, quer, KIPP.knie);
    drehe(F, F.B.RightLeg, quer, KIPP.knie);
  }
  // standing, bent forward over what one works at; the head stays up a little
  function beuge(F, w) {
    F.g.getWorldQuaternion(_x);
    const quer = new THREE.Vector3(1, 0, 0).applyQuaternion(_x);
    drehe(F, rumpf(F), quer, -w);
    drehe(F, F.B.Neck, quer, w * 0.35);
  }
  // how much too short the arms are for what the hands should hold
  function fehlt(F) {
    let m = -1;
    for (const [seite, ziel] of [
      ['Left', ARM.l && ARM.L],
      ['Right', ARM.r && ARM.R],
    ]) {
      const [a, b, c, d] = ['Arm', 'ForeArm', 'Hand', 'HandMiddle1'].map(n => F.B[seite + n]);
      if (!ziel || !a || !b || !c || !d) continue;
      const [A, U, E, K] = [a, b, c, d].map(k => k.getWorldPosition(new THREE.Vector3()));
      m = Math.max(m, A.distanceTo(ziel) - A.distanceTo(U) - U.distanceTo(E) - 0.6 * E.distanceTo(K));
    }
    return m;
  }
  const _a = new THREE.Vector3(),
    _b = new THREE.Vector3(),
    _c = new THREE.Vector3(),
    _d = new THREE.Vector3(),
    _p = new THREE.Vector3(),
    _q = new THREE.Quaternion(),
    _w = new THREE.Quaternion(),
    _x = new THREE.Quaternion();
  // turn a bone so that what points from it along von points along nach (world directions)
  function richte(F, bone, von, nach) {
    if (!F.sv.has(bone)) F.sv.set(bone, bone.quaternion.clone());
    _q.setFromUnitVectors(_c.copy(von).normalize(), _d.copy(nach).normalize());
    bone.getWorldQuaternion(_w);
    _w.premultiply(_q);
    bone.parent.getWorldQuaternion(_x).invert();
    bone.quaternion.copy(_x.multiply(_w));
    bone.updateMatrixWorld(true);
  }
  // two bones to a point, the elbow down and out
  function arm(F, A, M, E, ziel, s) {
    const a = A.getWorldPosition(new THREE.Vector3()),
      m = M.getWorldPosition(new THREE.Vector3()),
      e = E.getWorldPosition(new THREE.Vector3()),
      l1 = a.distanceTo(m),
      l2 = m.distanceTo(e),
      d = _a.copy(ziel).sub(a),
      D = Math.min(l1 + l2 - 0.005, Math.max(0.08, d.length()));
    d.normalize();
    // the elbow's side: away from the body and down (or as who asks says: outwards, down, back)
    F.g.getWorldQuaternion(_x);
    const [aus, ab, zurueck] = ARM.ell || [0.8, 0.6, 0];
    _p.set(s * aus, -ab, zurueck).applyQuaternion(_x);
    _p.addScaledVector(d, -_p.dot(d)).normalize();
    const c = Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))),
      k = _b
        .copy(a)
        .addScaledVector(d, l1 * c)
        .addScaledVector(_p, l1 * Math.sqrt(1 - c * c)),
      knick = k.clone();
    richte(F, A, m.clone().sub(a), knick.sub(a));
    M.getWorldPosition(m);
    E.getWorldPosition(e);
    richte(F, M, e.clone().sub(m), ziel.clone().sub(m));
  }
  // a hand holds something: how it lies (fingers' direction f, the line from the little finger to the thumb t), as game/avatar.js grip
  const lage = (E, K) => {
    const p = b => b.getWorldPosition(new THREE.Vector3()),
      h = p(E),
      f = p(K.m).sub(h),
      l = f.length();
    f.normalize();
    const t = p(K.i).sub(p(K.k));
    t.addScaledVector(f, -t.dot(f)).normalize();
    return { f, t, l };
  };
  // the arm s (−1 left, 1 right) to a point, the hand closed round what runs there along the direction daumen (null: only half closed, as
  // round a ball)
  function hand(F, seite, ziel, s, daumen) {
    const B = F.B,
      A = B[seite + 'Arm'],
      M = B[seite + 'ForeArm'],
      E = B[seite + 'Hand'];
    if (!A || !M || !E) return;
    arm(F, A, M, E, ziel, s);
    const K = { m: B[seite + 'HandMiddle1'], i: B[seite + 'HandIndex1'], k: B[seite + 'HandPinky1'] };
    if (!ARM.zu || !K.m || !K.i || !K.k) return;
    if (daumen) {
      // the hand goes on from the forearm, reaching forward a little, across what it holds
      const l = lage(E, K).l,
        f = E.getWorldPosition(new THREE.Vector3()).sub(M.getWorldPosition(_b)).normalize();
      F.g.getWorldQuaternion(_x);
      f.add(_c.set(0, 0, -ARM.vor).applyQuaternion(_x));
      f.addScaledVector(daumen, -f.dot(daumen)).normalize();
      const ruecken = new THREE.Vector3().crossVectors(f, daumen).multiplyScalar(s);
      // what is held lies in the palm, the wrist before it
      arm(
        F,
        A,
        M,
        E,
        ziel
          .clone()
          .addScaledVector(f, -l * 0.8)
          .addScaledVector(ruecken, l * 0.26),
        s
      );
      const L = lage(E, K),
        von = new THREE.Matrix4().makeBasis(L.f, L.t, new THREE.Vector3().crossVectors(L.f, L.t)),
        nach = new THREE.Matrix4().makeBasis(f, daumen, new THREE.Vector3().crossVectors(f, daumen));
      if (!F.sv.has(E)) F.sv.set(E, E.quaternion.clone());
      _q.setFromRotationMatrix(nach.multiply(von.transpose()));
      E.getWorldQuaternion(_w);
      _w.premultiply(_q);
      E.parent.getWorldQuaternion(_x).invert();
      E.quaternion.copy(_x.multiply(_w));
      E.updateMatrixWorld(true);
    }
    const { f, t } = lage(E, K),
      quer = t.multiplyScalar(s),
      laengs = f.multiplyScalar(-s);
    for (const n of ['Index', 'Middle', 'Ring', 'Pinky'])
      [1.1, 1.25, 0.75].forEach((w, i) => drehe(F, B[seite + 'Hand' + n + (i + 1)], quer, w * ARM.zu));
    [0.3, 0.45, 0.5].forEach((w, i) => drehe(F, B[seite + 'HandThumb' + (i + 1)], laengs, w * ARM.zu));
    // a ball lies in front of the palm, where the hand really is
    if (ARM.ball && !daumen) {
      const L = lage(E, K),
        c = E.getWorldPosition(new THREE.Vector3())
          .addScaledVector(L.f, L.l * 0.95)
          .addScaledVector(new THREE.Vector3().crossVectors(L.f, L.t), -s * (ARM.ball.r + 0.017));
      ARM.ball.setze([c.x, -c.z, c.y]);
    }
  }
  KERN.tick(
    () => {
      if (!ARM.an && !KIPP.an) return;
      const A = window.AVATAR,
        F = A && A.fig;
      if (!F || !F.g.visible || !F.B || !F.sv) return;
      safe(() => {
        if (KIPP.an && PLAY.seat) kippe(F);
        else if (ARM.beuge) {
          // so far as asked, and on until the hands reach what they hold (the figure's own movement may bend it already)
          beuge(F, ARM.beuge);
          for (let i = 0; i < 8 && fehlt(F) > 0; i++) beuge(F, ARM.beuge * 0.2);
        }
        // (the figure looks along −z of its group: its left is −x)
        if (ARM.l) hand(F, 'Left', ARM.L, -1, ARM.dl);
        if (ARM.r) hand(F, 'Right', ARM.R, 1, ARM.dr);
        F.model.updateMatrixWorld(true);
      });
    },
    'gg/gg_spass:arme',
    { late: true }
  );
  // ---------------- small meshes of our own (a pumpkin in the air, a flag): made when needed, given back ----------------
  function mesh(teile, o = {}) {
    const G = new THREE.Group(),
      by = new Map();
    for (const p of teile) {
      if (!by.has(p.m)) by.set(p.m, []);
      by.get(p.m).push(GB3D.geoOf(p));
    }
    for (const [m, L] of by)
      for (const g of L) {
        const me = new THREE.Mesh(g, GB3D.mat(m, { farbe: 'natur' }));
        me.castShadow = !!o.schatten;
        me.receiveShadow = true;
        me.userData.noMerge = true;
        G.add(me);
      }
    G.name = 'spass';
    G.userData.noMerge = true;
    scene.add(G);
    return G;
  }
  function gib(G) {
    if (!G) return;
    scene.remove(G);
    G.traverse(o => o.isMesh && o.geometry.dispose());
    markDirty(true);
  }
  // ---------------- the shelf of the library ----------------
  const PREIS = new Map(),
    eur = T => {
      if (!PREIS.has(T.id))
        PREIS.set(
          T.id,
          safe(() => GBLISTE.summe(GBBAU.build(T.id, {})).alles, 0)
        );
      return PREIS.get(T.id);
    };
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.bibliothek.regal({
      id: 'spass',
      name: 'Verrücktes',
      kurz: 'Spaß', // (the head of the library keeps its three rows)
      order: 33,
      art: 'bau',
      eintraege: () =>
        GBKAT.TYPEN.filter(T => T.spass).map(T => ({
          id: T.id,
          art: 'bau',
          name: T.name,
          gruppe: '',
          bild:
            (window.GBBILD && window.GBBILD.url && safe(() => window.GBBILD.url('bau', T.id), '')) ||
            (window.GBAU && window.GBAU.pic ? window.GBAU.pic(T) : ''),
          zeile: `${T.pflock ? GG.de(T.def.w) + ' m lang' : GG.de(T.def.w) + ' × ' + GG.de(T.def.d) + ' m'} · ${GG.eur(eur(T))}`,
          text: T.text,
        })),
    });
  });
  return {
    S,
    DA,
    LAUF,
    art: (name, A) => ARTEN.set(name, A),
    nutze,
    schluss,
    hinweis,
    denke,
    arme,
    neige,
    mesh,
    gib,
    V,
    get nutzung() {
      return N;
    },
    // (tests) where the hands are and what they hold
    arm: ARM,
    // (tests) the thing of an id as registered now
    ding: id => DA.get(id) || null,
  };
})();
window.GGSPASS = GGSPASS;
