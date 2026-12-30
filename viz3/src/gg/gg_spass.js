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
import { GGSPHAND } from './gg_spass_hand.js';
import { GGFINGER } from './gg_finger.js';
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
    leiste();
    return o;
  }
  // V60: what E, Q, W and S do while one uses a thing stands as buttons beside it on a page for fingers (o.finger(): [[word, key, held down?], …]); a finger that stays down holds the key down
  const FB = { el: null, html: '' };
  function leiste() {
    const L = N && N.finger && GGFINGER.an() ? safe(() => N.finger(), null) : null,
      html = (L || [])
        .map(([wort, k, halt]) => `<button type="button" data-k="${k}"${halt ? ' class="halt"' : ''}>${wort}</button>`)
        .join('');
    if (html === FB.html) return;
    FB.html = html;
    if (!FB.el) {
      const el = (FB.el = document.createElement('div'));
      el.id = 'ggsfinger';
      el.className = 'vw-bleibt';
      const auf = e => {
        const k = el.dataset.liegt;
        e.stopPropagation();
        if (!k) return;
        delete el.dataset.liegt;
        GGFINGER.halte(k, false);
      };
      el.addEventListener('pointerdown', e => {
        e.stopPropagation();
        const b = e.target.closest('button');
        if (!b) return;
        e.preventDefault();
        auf(e);
        // (the button may be another one before the finger is up: the row hears the end)
        safe(() => el.setPointerCapture(e.pointerId));
        el.dataset.liegt = b.dataset.k;
        GGFINGER.halte(b.dataset.k, true);
      });
      for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, auf);
      for (const n of ['click', 'dblclick', 'contextmenu', 'touchstart'])
        el.addEventListener(n, e => (e.stopPropagation(), n === 'contextmenu' && e.preventDefault()), {
          passive: n !== 'contextmenu',
        });
      document.getElementById('p-3d').appendChild(el);
    }
    FB.el.hidden = !html;
    FB.el.innerHTML = html;
    // (nothing else near by offers itself meanwhile: shell/css/handy.css)
    if (html) document.body.dataset.ggsfinger = '1';
    else delete document.body.dataset.ggsfinger;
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
    leiste();
    if (window.GG && window.GG.on) safe(() => window.GG.hinweis(null));
    safe(() => o.ende && o.ende());
    ARM.an = false;
    neige(null);
    KERN.emit('spass:ende', { id: o.X.id, art: o.X.sp.art });
    markDirty();
    return true;
  }
  // one line of help while one uses a thing: in the workplace its hint line, else a thought
  // tf: the same without keys – what they do stands on the buttons
  function hinweis(t, tf) {
    if (tf !== undefined && GGFINGER.an()) t = tf;
    leiste();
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
  // ---------------- the figure's hands (how they close: gg_spass_hand.js) ----------------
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
  KERN.tick(
    () => {
      if (!ARM.an && !KIPP.an) return;
      const A = window.AVATAR,
        F = A && A.fig;
      if (!F || !F.g.visible || !F.B || !F.sv) return;
      safe(() => {
        const sitzt = KIPP.an && PLAY.seat;
        if (sitzt) GGSPHAND.kippe(F, KIPP);
        GGSPHAND.halte(F, ARM, !sitzt);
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
