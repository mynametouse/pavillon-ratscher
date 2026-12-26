// ===================== natur-korb 5: the basket and the plates one carries, set down and taken up again (GGKORB) =====================
// Falko, 24.12.2026: „es wäre doch schön wenn ich meinen sammelkorb wenn ich essen im garten sammle auch wieder abstellen kann (bisher geht das nicht)“.
// Q sets down what one carries – the plate first, then the basket – where one looks: ground, table, bench, worktop, terrace (gg/gg_ablage.js finds the free place).
// A hint shows only while one carries something, stands or strolls, and looks at a place that takes it; Q works without it, too. It stays there, filled as it is, over
// a reload; E beside it takes it up again. What stood on something that is taken away sinks to what lies below.
//   GGKORB.ab(jetzt)  sets down   .korbNehmen()   .teller(g, ort)  a dish set somewhere: { x, y, z, a, art }   .nimm(t)   .iss(t)   .weg(t)
//   GGKORB.L  the plates: { g, x, y, z, a, art, rest, hand, m }        .kueche: set by gg/gg_kochen.js – what one can do with the basket in a kitchen
//   GGKORB.zustand()  (tests)
// Kept in pav-ernte-v1 (steht, teller), places in the drawing's coordinates (ORT.merke). Meshes: the basket's two, one each plate; no light, no program of its own.
import * as THREE from 'three';
import { cam, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { LAGE } from '../core/gartenrahmen.js';
import { PLAY, SFX } from '../game/play.js';
import { CAM3 } from '../game/player.js';
import { ORT, P } from '../game/walkable.js';
import { HUD } from '../game/hud.js';
import { BLD, worldOf } from '../garden/site_base.js';
import { GPEFORM as F } from '../gplan/gp_ernte_form.js';
import { GPERNTE as E } from '../gplan/gp_ernte.js';
import { GPTELLER } from '../gplan/gp_teller_form.js';
import { GPGERICHTE } from '../gplan/gp_gerichte.js';
import { GGABLAGE as A } from './gg_ablage.js';
import { GGERNTEBILD as B } from './gg_ernte_bild.js';
import { GGERNTE as G } from './gg_ernte.js';
import { GGERNTEKUECHE as KU } from './gg_ernte_kueche.js';
export const GGKORB = (() => {
  const { min, max, hypot, sin, cos, PI, abs, round } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => t * t * (3 - 2 * t),
    v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  // the foot of a thing, how wide it is higher up and from where on, its height
  const KORB = { a: 0.158, b: 0.12, A: 0.2, B: 0.152, za: 0.1, h: 0.4 };
  const form = t => {
    if (!t) return KORB;
    // (its foot is smaller, but nobody sets a plate down half over the edge)
    const [a, b, h] = GPTELLER.mass(t.g);
    return { a: a * 0.9, b: b * 0.9, A: a * 0.96, B: b * 0.96, za: 0.02, h, rand: 0.05 };
  };
  const S = {
    ziel: null, // where it would stand
    zeig: false, // the hint shows
    ruhig: 0, // seconds without a quick step
    uhr: 0,
    zug: null, // on its way: { t, d, von, nach, r0, r1, was, ende }
    kueche: null, // gg/gg_kochen.js
    besteck: '', // what the hand eats with just now
    n: { ab: 0, auf: 0, teller: 0, gegessen: 0 },
  };
  const L = []; // the plates
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg/gg_korb', e);
      return d;
    }
  };
  const vorGriff = () => (window.GGGRIFF && GGGRIFF.an && !(GGGRIFF.armiert && GGGRIFF.armiert()) ? 3 : 0);
  const imWeg = () => !!(window.GGGRIFF && GGGRIFF.an && GGGRIFF.armiert && GGGRIFF.armiert());
  const spielt = () => !!KU.SP.L || !!G.U.lauf;
  const inHand = () => L.find(t => t.hand) || null;
  // what Q sets down now: the plate in the hand, else the basket on the arm
  const traegt = () => inHand() || (G.U.trage ? KORB : null);
  // ---------------- kept ----------------
  function speichere() {
    const Z = G.Z,
      k = o => {
        const [x, y, w] = ORT.merke(o.x, o.y);
        return {
          x: round(x * 1000) / 1000,
          y: round(y * 1000) / 1000,
          z: round(o.z * 1000) / 1000,
          a: round((o.a + (w * PI) / 180) * 100) / 100,
          art: o.art,
          // the very place for as long as the garden lies as it does now: what the drawing keeps can be a step beside it (game/walkable.js neben)
          e: [round(o.x * 1000) / 1000, round(o.y * 1000) / 1000, round(o.a * 1000) / 1000, LAGE.an ? 1 : 0],
        };
      };
    Z.steht = G.U.steht ? k(G.U.steht) : null;
    Z.teller = L.map(t =>
      Object.assign({ g: t.g, rest: round(t.rest * 100) / 100 }, k(t), t.hand ? { hand: true } : null)
    );
    G.speichere();
  }
  const lies = o => {
    if (o.e && !!o.e[3] === LAGE.an) return { x: o.e[0], y: o.e[1], z: o.z, a: o.e[2], art: o.art };
    const [x, y, w] = ORT.lies(o.x, o.y);
    return { x, y, z: o.z, a: o.a - (w * PI) / 180, art: o.art };
  };
  // ---------------- a plate drawn ----------------
  const dampft = t =>
    ['suppe', 'eintopf', 'kompott', 'tee', 'pfanne', 'ofen', 'ei', 'pfannkuchen', 'pell', 'kuchen'].includes(t.g.art);
  function male(t, neu = false) {
    const r = round(t.rest * 8) / 8,
      o = { g: t.g, rest: r, ohne: !!t.ohne };
    if (!t.m) {
      t.m = B.mesh([{ ding: 'gericht', o }], 'teller');
      t.m.userData.ablage = true; // (another thing can stand beside it, not in it)
      scene.add(t.m);
    } else if (neu || t.mr !== r) B.setze(t.m, [{ ding: 'gericht', o }]);
    t.mr = r;
    stell(t);
    markDirty(true);
    return t.m;
  }
  function stell(t) {
    if (!t.m || t.hand) return;
    t.m.position.set(t.x, t.z, -t.y);
    t.m.rotation.set(0, t.a, 0);
  }
  function teller(g, o) {
    const t = Object.assign({ g, rest: 1, x: 0, y: 0, z: 0, a: 0, art: 'platte', hand: false, heiss: 75, m: null }, o);
    L.push(t);
    // more than six are too much to carry off: the oldest eaten ones are washed up
    while (L.length > 6) weg(L.find(q => q.rest <= 0.02) || L[0], true);
    male(t);
    S.n.teller++;
    speichere();
    return t;
  }
  function weg(t, still) {
    const i = L.indexOf(t);
    if (i < 0) return;
    L.splice(i, 1);
    if (t.m) {
      t.m.removeFromParent();
      t.m.geometry.dispose();
    }
    if (!still && SFX.click) SFX.click();
    A.vergiss();
    speichere();
    markDirty(true);
  }
  // ---------------- set down, take up ----------------
  function ziele(jetzt, o = {}) {
    const t = traegt();
    if (!t) return null;
    const f = form(t === KORB ? null : t),
      basis = { jetzt, reich: 1.32 };
    let z = A.ziel(f, Object.assign(basis, o));
    // Q without a place in view: before one's feet, then beside them
    if (!z && jetzt) for (const tief of [-40, -52, -66]) if ((z = A.ziel(f, { reich: 1.32, tief, nah: true }))) break;
    return z;
  }
  function zug(o) {
    S.zug = Object.assign({ t: 0, d: 0.42 }, o);
    markDirty();
  }
  function ab(jetzt = true) {
    const t = traegt();
    if (!t || S.zug || spielt() || P.mode !== 'walk') return false;
    let z = ziele(jetzt);
    if (!z) {
      if (!jetzt) return false;
      // nowhere a free hand's breadth: right where one stands, a step ahead
      const a = (P.yaw * PI) / 180,
        x = P.x + sin(a) * 0.45,
        y = P.y + cos(a) * 0.45;
      if (A.nass(x, y)) {
        PLAY.think(t === KORB ? 'Hier steht der Korb nicht gut.' : 'Hier steht der Teller nicht gut.', 2200);
        return true;
      }
      z = { x, y, z: A.boden(x, y), az: -a, art: 'boden' };
    }
    S.ziel = null;
    S.zeig = false;
    ring(null);
    const o = { x: z.x, y: z.y, z: z.z, a: z.az, art: z.art };
    // a plate lies with its front to the one who set it down
    if (t !== KORB) o.a = -(P.yaw * PI) / 180;
    if (t === KORB) {
      const g = G.korbDa();
      G.U.trage = false;
      G.U.steht = o;
      G.U.halt = true;
      zug({
        obj: g,
        von: g.position.clone(),
        r0: g.rotation.y,
        nach: v3(o.x, o.z, -o.y),
        r1: o.a,
        ende: () => {
          G.U.halt = false;
          G.korbSteht();
          G.ton('korb');
        },
      });
    } else {
      t.hand = false;
      Object.assign(t, o);
      zug({
        obj: t.m,
        von: t.m.position.clone(),
        r0: t.m.rotation.y,
        nach: v3(o.x, o.z, -o.y),
        r1: o.a,
        ende: () => (stell(t), klirr()),
      });
    }
    if (window.GGERNTEHAND) GGERNTEHAND.aus();
    S.n.ab++;
    A.vergiss();
    speichere();
    KERN.emit('ernte:abgestellt', { was: t === KORB ? 'korb' : 'teller', art: o.art });
    return true;
  }
  // a plate on wood: two short high tones
  function klirr(v = 1) {
    G.ton('geschirr', v);
  }
  function korbNehmen() {
    if (S.zug || spielt() || (!G.U.steht && !G.U.trage)) return false;
    if (G.U.trage) return true;
    if (inHand() && L.length) {
      // (the plate stays in the other hand)
    }
    const g = G.korbDa();
    G.U.steht = null;
    G.U.halt = true;
    G.ton('korb', 0.8);
    zug({
      obj: g,
      d: 0.36,
      von: g.position.clone(),
      r0: g.rotation.y,
      arm: () => G.armPlatz(),
      ende: () => {
        G.U.halt = false;
        G.U.trage = true;
      },
    });
    S.n.auf++;
    A.vergiss();
    speichere();
    KERN.emit('ernte:genommen', { was: 'korb' });
    return true;
  }
  function nimm(t) {
    if (S.zug || spielt() || !t || t.hand) return false;
    const alt = inHand();
    if (alt) return false;
    if (PLAY.carry) PLAY.select(-1, true);
    klirr(0.6);
    zug({
      obj: t.m,
      d: 0.34,
      von: t.m.position.clone(),
      r0: t.m.rotation.y,
      arm: () => handPlatz(),
      ende: () => (t.hand = true),
    });
    S.n.auf++;
    A.vergiss();
    KERN.emit('ernte:genommen', { was: 'teller' });
    setTimeout(speichere, 500);
    return true;
  }
  // where the plate is held: before the right hand, level
  const _f = v3(),
    _r = v3(),
    AUF = v3(0, 1, 0);
  function richtung() {
    const a = (P.yaw * PI) / 180;
    _f.set(sin(a), 0, -cos(a));
    _r.set(cos(a), 0, sin(a));
    return -a;
  }
  let gang = 0;
  function handPlatz() {
    const r = richtung(),
      sitz = !!PLAY.seat,
      p = CAM3.on
        ? v3(P.x, P.feet + 1.08, -P.y)
            .addScaledVector(_f, 0.36)
            .addScaledVector(_r, 0.12)
        : cam.position
            .clone()
            .addScaledVector(AUF, sitz ? -0.46 : -0.3)
            .addScaledVector(_f, sitz ? 0.4 : 0.5)
            .addScaledVector(_r, sitz ? 0 : 0.17);
    p.y += 0.006 * sin(gang * 2);
    return { p, r: r + (sitz ? 0 : 0.12) };
  }
  const _z = v3(),
    _p = v3(),
    HA = { R: null, L: null };
  function hand(dt) {
    const t = inHand();
    if (!t || CAM3.on || !window.GGERNTEHAND) return;
    const o = handPlatz();
    _p.copy(o.p)
      .addScaledVector(_r, GPTELLER.mass(t.g)[0] * 0.82)
      .addScaledVector(_f, -0.05);
    _p.y += 0.004;
    _z.copy(cam.position).addScaledVector(AUF, -0.52).addScaledVector(_r, 0.36).sub(_p).normalize();
    HA.R = { p: _p, z: _z, y: AUF, pose: 'grip' };
    HA.L = G.haltHand ? G.haltHand() : null;
    GGERNTEHAND.zeig(HA, dt);
  }
  // ---------------- the mark on the place: a soft ring, only with the hint ----------------
  let RING = null;
  function ring(z, f) {
    if (!z) {
      if (RING && RING.visible) {
        RING.visible = false;
        markDirty();
      }
      return;
    }
    if (!RING) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const x = c.getContext('2d'),
        g = x.createRadialGradient(64, 64, 34, 64, 64, 62);
      g.addColorStop(0, 'rgba(255,250,236,0)');
      g.addColorStop(0.55, 'rgba(255,250,236,0.16)');
      g.addColorStop(0.8, 'rgba(255,250,236,0.72)');
      g.addColorStop(1, 'rgba(255,250,236,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      RING = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2),
        new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.8, depthWrite: false })
      );
      RING.name = 'ernte:ring';
      RING.renderOrder = 4;
      RING.userData.noMerge = true;
      scene.add(RING);
    }
    RING.position.set(z.x, z.z + 0.006, -z.y);
    RING.rotation.y = z.az;
    RING.scale.set(f.a * 1.32, 1, f.b * 1.36);
    if (!RING.visible) RING.visible = true;
    markDirty();
  }
  // ---------------- the button's second line (Q) ----------------
  const naheTeller = () => {
    let b = null,
      d0 = 1.35;
    for (const t of L) {
      if (t.hand) continue;
      const d = hypot(t.x - P.x, t.y - P.y) + (schaut(t) ? 0 : 0.6);
      if (d < d0 && t.z > P.feet - 0.4 && t.z < P.feet + 1.5) {
        d0 = d;
        b = t;
      }
    }
    return b;
  };
  // is it roughly where one looks
  function schaut(o, grad = 34) {
    const a = (P.yaw * PI) / 180,
      b = (P.pitch * PI) / 180,
      e = P.feet + 1.6,
      dx = o.x - P.x,
      dy = o.y - P.y,
      dz = o.z + 0.1 - e,
      l = hypot(dx, dy, dz) || 1;
    return (dx * sin(a) * cos(b) + dy * cos(a) * cos(b) + dz * sin(b)) / l > cos((grad * PI) / 180);
  }
  PLAY.zweit(() => {
    if (P.mode === 'walk' && !imWeg() && !spielt() && !S.zug) {
      const t = traegt();
      if (t) {
        if (S.zeig && S.ziel)
          return {
            label: t === KORB ? 'Korb abstellen' : 'Abstellen',
            run: () => ab(true),
            allein: true,
            pos: [S.ziel.x, S.ziel.y, S.ziel.z],
          };
      } else {
        const q = S.kueche && S.kueche.q ? S.kueche.q() : null;
        if (q) return q;
        const n = naheTeller();
        if (n && n.rest > 0.02 && n.art !== 'kueche' && !PLAY.seat) return { label: 'Mitnehmen', run: () => nimm(n) };
      }
    }
    return null;
  });
  // Q without the hint (and past a tool in the hand: that goes down first, game/play.js)
  window.addEventListener('keydown', e => {
    if (
      String(e.key || '').toLowerCase() !== 'q' ||
      e.repeat ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement && document.activeElement.tagName)) return;
    if (P.mode !== 'walk' || HUD.open || HUD.invOpen || PLAY.seat || PLAY.hold || PLAY.carry || imWeg()) return;
    if (traegt() && ab(true)) e.preventDefault();
  });
  // ---------------- E: the basket, the plates ----------------
  KERN.act({
    id: 'ggkorb',
    r: 1.55,
    gest3: null,
    get prio() {
      return 0.55 + vorGriff() + (G.U.steht && schaut(G.U.steht, 26) ? 0.5 : 0);
    },
    obj: () => (G.U.steht ? G.korbDa() : null),
    label: () => {
      if (!G.U.steht || spielt() || S.zug || PLAY.seat) return null;
      const k = S.kueche && S.kueche.e ? S.kueche.e() : null;
      return k ? k.label : inHand() ? null : 'Korb nehmen';
    },
    pos: () =>
      G.U.steht ? [G.U.steht.x, G.U.steht.y, max(P.feet - 0.4, min(P.feet + 2.3, G.U.steht.z + 0.25))] : null,
    run: () => {
      const k = S.kueche && S.kueche.e ? S.kueche.e() : null;
      if (k) return void k.run();
      korbNehmen();
    },
  });
  KERN.act({
    id: 'ggteller',
    r: 1.4,
    gest3: null,
    get prio() {
      const t = naheTeller();
      return 0.5 + vorGriff() + (t && schaut(t, 24) ? 0.7 : 0);
    },
    label: () => {
      if (spielt() || S.zug) return null;
      const t = naheTeller() || (PLAY.seat ? inHand() : null);
      if (!t) return null;
      if (t.rest <= 0.02) return PLAY.seat ? null : 'Abräumen';
      if (t.art === 'kueche' && !PLAY.seat) return inHand() ? null : t.g.name + ' nehmen';
      if (t.g.art === 'strauss') return PLAY.seat || inHand() ? null : 'Blumen mitnehmen';
      return (t.g.art === 'tee' ? 'Trinken · ' : 'Essen · ') + t.g.name;
    },
    pos: () => {
      const t = naheTeller() || (PLAY.seat ? inHand() : null);
      return t ? (t.hand ? [P.x, P.y, P.feet + 0.8] : [t.x, t.y, max(P.feet - 0.4, t.z + 0.1)]) : null;
    },
    run: () => {
      const t = naheTeller() || (PLAY.seat ? inHand() : null);
      if (!t) return;
      if (t.rest <= 0.02) return void weg(t);
      if ((t.art === 'kueche' && !PLAY.seat) || t.g.art === 'strauss') return void nimm(t);
      iss(t);
    },
  });
  // ---------------- eating ----------------
  // a seat at the plate, if there is one: today's and planned ones alike are entries of the action button
  function platzNehmen(t) {
    const L2 = [];
    for (const a of KERN.acts()) {
      if (!/^(seat:|gginnen:|ggsitz)/.test(a.id || '') || a.id === 'gginnen:tun') continue;
      const p = safe(() => (typeof a.pos === 'function' ? a.pos() : a.pos), null),
        d = p ? hypot(p[0] - t.x, p[1] - t.y) : 9;
      if (d > 1.9) continue;
      const l = safe(() => a.label(), null);
      if (l && /setzen|hinsetzen|sitz|platz nehmen/i.test(l))
        L2.push({ a, p, d, w: d + 0.6 * hypot(p[0] - P.x, p[1] - P.y) });
    }
    for (const s of L2.sort((a, b) => a.w - b.w).slice(0, 4)) {
      // farther away than the arm: the plate comes along to that seat, if the same table reaches there
      const hin =
        s.d > 0.9
          ? safe(
              () =>
                A.neben(form(t), { x: s.p[0], y: s.p[1], z: t.z, a: t.a }, (x, y) => {
                  const q = hypot(x - s.p[0], y - s.p[1]);
                  return q > 0.3 && q < 0.95;
                }),
              null
            )
          : t;
      if (!hin) continue;
      safe(() => s.a.run());
      if (!PLAY.seat) continue;
      if (hin !== t) {
        Object.assign(t, { x: hin.x, y: hin.y, z: hin.z, a: (-(PLAY.seat.yaw || 0) * PI) / 180 });
        zug({
          obj: t.m,
          d: 0.6,
          von: t.m.position.clone(),
          r0: t.m.rotation.y,
          nach: v3(t.x, t.z, -t.y),
          r1: t.a,
          ende: () => (stell(t), klirr(0.6)),
        });
        speichere();
      }
      return true;
    }
    return false;
  }
  let essen = null;
  function iss(t) {
    if (!t || t.rest <= 0.02 || spielt() || essen) return false;
    if (CAM3.on) return void KU.B.drittes(() => iss(t));
    let eigen = false;
    if (!PLAY.seat && t.art !== 'kueche') eigen = !platzNehmen(t);
    if (!PLAY.seat && eigen) {
      // no chair: standing at a table, on one's knees where it stands on the ground
      const a = Math.atan2(t.x - P.x, t.y - P.y),
        d = clamp(hypot(t.x - P.x, t.y - P.y), 0.36, 0.52),
        x = t.x - sin(a) * d,
        y = t.y - cos(a) * d,
        tief = t.z - P.feet < 0.5,
        eye = P.feet + (tief ? 0.95 : 1.5);
      KU.B.platz(x, y, eye, (a * 180) / PI, (Math.atan2(t.z - eye, d + 0.12) * 180) / PI);
    }
    essen = t;
    const N = t.g.art === 'kuchen' ? 3 : 4,
      r0 = t.rest,
      ziel = t.g.art === 'kuchen' ? max(0, r0 - 0.125) : 0,
      T = [],
      B1 = GPTELLER.besteck(t.g),
      nass = !!B1 && B1.ding === 'loeffel',
      // the tool's length from its tip to the middle of the fist; a bare hand holds the piece itself
      lang = B1 ? EL.lang : 0.035;
    const wo = () => (t.hand ? handPlatz().p : v3(t.x, t.z, -t.y));
    // the eyes go to the plate and stay there (sitting down turns them to the table first, game/play.js)
    const schauHin = dt => {
      const w = wo(),
        s = PLAY.seat,
        dx = w.x - (s ? s.x : P.x),
        dy = -w.z - (s ? s.y : P.y),
        dz = w.y - (s ? s.eye : P.feet + (P.eyeH || 1.62)),
        k = 1 - Math.exp(-dt * 5);
      let e = (Math.atan2(dx, dy) * 180) / PI - P.yaw;
      e = ((((e + 180) % 360) + 360) % 360) - 180;
      P.yaw += e * k;
      P.pitch += (max(-62, (Math.atan2(dz, max(0.3, hypot(dx, dy))) * 180) / PI) + 6 - P.pitch) * k;
    };
    // the tip of the tool and the way from it to the hand: in the food, before the mouth (below the picture), on the rim, at rest
    const cf = v3(),
      ch = v3(),
      lage = {
        teller: i => {
          const p = wo();
          p.y += nass ? 0.043 : 0.024;
          p.addScaledVector(_r, [0.014, -0.016, 0.006, -0.01][i % 4]).addScaledVector(
            _f,
            [0.004, 0.012, -0.014, 0][i % 4]
          );
          return [
            p,
            v3().addScaledVector(_r, EL.D0[0]).addScaledVector(_f, EL.D0[1]).addScaledVector(AUF, EL.D0[2]).normalize(),
          ];
        },
        mund: () => {
          cf.set(0, 0, -1).applyQuaternion(cam.quaternion);
          ch.set(0, 1, 0).applyQuaternion(cam.quaternion);
          return [
            cam.position.clone().addScaledVector(cf, 0.06).addScaledVector(ch, -0.1),
            v3().addScaledVector(_r, EL.D1[0]).addScaledVector(cf, EL.D1[1]).addScaledVector(ch, EL.D1[2]).normalize(),
          ];
        },
        rand: () => {
          const p = wo().addScaledVector(_r, 0.105).addScaledVector(_f, 0.075);
          p.y += 0.03;
          return [p, v3().addScaledVector(_f, -1).addScaledVector(AUF, 0.12).normalize()];
        },
        ruhe: () => {
          const h = KU.B.ruhe('R'),
            d = v3().addScaledVector(_r, 0.5).addScaledVector(_f, -0.8).normalize();
          return [h.addScaledVector(d, -lang), d];
        },
      };
    // what the hand holds: the tool, and on it the mouthful
    let W = null;
    const ohne = an => {
      if (!B1 || !B1.liegt || !!t.ohne === an) return;
      t.ohne = an;
      male(t, true);
    };
    const nimm = () => {
      if (W || !B1) return;
      W = new THREE.Group();
      W.matrixAutoUpdate = false;
      W.add(B.mesh([{ ding: B1.ding, o: {}, M: nass ? F.um.y(PI) : F.an(0, 0, 0) }], 'besteck'));
      const sorten = (t.g.S || []).filter(q => E.SORTEN[q] && !E.SORTEN[q].bund);
      W.bissen = B.mesh(
        [
          {
            ding: 'schnitze',
            o: {
              S: sorten.length ? sorten : ['zucchini', 'moehre'],
              n: nass ? 5 : 2,
              r: nass ? 0.026 : 0.01,
              hauf: 0.01,
              braun: 0.2,
              k: 3,
            },
            M: F.reihe(F.an(0, nass ? 0.004 : 0.006, nass ? -0.068 : -0.076), F.gross(0.42)),
          },
        ],
        'bissen'
      );
      W.bissen.visible = false;
      W.add(W.bissen);
      scene.add(W);
      if (B1.liegt) klirr(0.3);
      ohne(true);
      S.besteck = B1.ding;
    };
    const lass = () => {
      if (!W) return;
      W.removeFromParent();
      for (const m of W.children) m.geometry.dispose();
      W = null;
      S.besteck = '';
    };
    const X = v3(),
      Y = v3();
    // the hand between two of those places (u 0 … 1), over a small arc
    const halte = (a, b, u, bogen = 0) => {
      const tip = a[0].clone().lerp(b[0], u),
        D = a[1].clone().lerp(b[1], u).normalize();
      tip.y += sin(u * PI) * bogen;
      const h = tip.clone().addScaledVector(D, lang);
      if (W) {
        X.crossVectors(AUF, D).normalize();
        Y.crossVectors(D, X);
        W.matrix.makeBasis(X, Y, D).setPosition(tip.addScaledVector(D, nass ? 0.078 : 0.086));
        W.matrixWorldNeedsUpdate = true;
      }
      KU.B.hand(
        'R',
        h,
        'grip',
        v3().addScaledVector(D, -EL.H[0]).addScaledVector(AUF, EL.H[1]).addScaledVector(_r, EL.H[2])
      );
      // the left one: beside the plate, or it holds it
      const l = wo()
        .addScaledVector(_r, -GPTELLER.mass(t.g)[0] * (t.hand ? 0.85 : 1.3))
        .addScaledVector(_f, t.hand ? 0 : -0.1);
      l.y += t.hand ? 0 : 0.03;
      KU.B.hand('L', l, t.hand ? 'grip' : 'relax');
    };
    T.push({ d: 0.7, lauf: (k, dt) => (schauHin(dt), richtung()) });
    if (B1 && B1.liegt)
      T.push({
        d: 0.8,
        lauf(k, dt) {
          schauHin(dt);
          richtung();
          if (k > 0.72) nimm();
          halte(lage.ruhe(), lage.rand(), glatt(min(1, k / 0.72)), 0.03);
        },
        aus: nimm,
      });
    for (let i = 0; i < N; i++)
      T.push({
        d: 1.8,
        an: nimm,
        lauf(k, dt) {
          schauHin(dt);
          richtung();
          const da = lage.teller(i),
            mund = lage.mund();
          if (k < 0.3) halte(i ? mund : B1 && B1.liegt ? lage.rand() : lage.ruhe(), da, glatt(k / 0.3), 0.03);
          else if (k < 0.46) {
            const w = (k - 0.3) / 0.16;
            da[0].addScaledVector(_f, 0.014 * sin(w * PI * 2)).y -= 0.008 * sin(w * PI);
            halte(da, da, 0);
          } else halte(da, mund, glatt(min(1, (k - 0.46) / 0.42)), 0.02);
          if (W) W.bissen.visible = k > 0.38 && k < 0.92;
          if (dampft(t) && t.heiss > 0 && Math.random() < 0.05) KU.B.dampfe(wo(), 1, 0.4);
        },
        aus() {
          t.rest = r0 + ((ziel - r0) * (i + 1)) / N;
          if (N - 1 === i) t.rest = ziel;
          male(t);
          klirr(0.35);
        },
      });
    // the tool goes back onto the rim
    T.push({
      d: 0.7,
      lauf(k, dt) {
        schauHin(dt);
        richtung();
        const r = B1 && B1.liegt ? lage.rand() : lage.ruhe();
        if (W) W.bissen.visible = false;
        if (k < 0.7) halte(lage.mund(), r, glatt(k / 0.7), 0.02);
        else {
          if (W) {
            lass();
            ohne(false);
            if (B1.liegt) klirr(0.25);
          }
          halte(r, lage.ruhe(), glatt((k - 0.7) / 0.3));
        }
      },
    });
    KU.B.spiele(T, () => {
      essen = null;
      lass();
      ohne(false);
      KU.B.auf();
      t.rest = max(0, ziel);
      male(t);
      S.n.gegessen++;
      speichere();
      const wer = mitesser(t);
      PLAY.think(wer || t.g.wort || SATZ[t.g.art] || 'Das war gut.', 4200);
      KERN.emit('ernte:gegessen', { id: t.g.art, name: t.g.name, mit: !!wer });
    });
    return true;
  }
  // from the tip to the hand (right, forward, up): in the food; before the mouth in the picture's own directions; the side of the thumb (against the tool, up, right)
  const EL = { lang: 0.125, D0: [0.72, -0.42, 0.55], D1: [0.9, 0.3, -0.3], H: [0.8, 0.5, 0] };
  const SATZ = {
    suppe: 'Das wärmt bis in die Zehen.',
    eintopf: 'Das wärmt bis in die Zehen.',
    pfanne: 'Aus dem eigenen Beet schmeckt es eben anders.',
    ofen: 'Süß vom Ofen. Davon hätte ich noch einen Teller genommen.',
    kuchen: 'Noch ein Stück? Später.',
    quark: 'Kühl, süß, und noch ein bisschen Sonne darin.',
    salat: 'Frischer geht es nicht.',
    brot: 'So einfach, so gut.',
    pell: 'Mehr braucht es nicht.',
    ei: 'So fängt ein guter Tag an.',
    tee: 'Heiß und selbst gepflückt.',
    pfannkuchen: 'Noch warm. Der letzte Bissen ist der beste.',
    kompott: 'Lauwarm, wie früher.',
    roh: 'Einfach so ist es auch gut.',
  };
  // someone at the same table eats along: another plate near by gets emptier, too
  function mitesser(t) {
    const da = safe(() => S.kueche && S.kueche.leute && S.kueche.leute(t), null);
    if (!da || !da.length) return '';
    const q = L.find(o => o !== t && !o.hand && o.rest > 0.02 && hypot(o.x - t.x, o.y - t.y) < 2.2);
    if (q) {
      q.rest = q.g.art === 'kuchen' ? max(0, q.rest - 0.125 * da.length) : 0;
      male(q);
    } else if (t.g.art === 'kuchen') t.rest = max(0, t.rest - 0.125 * da.length);
    return da.length === 1
      ? `${da[0]} isst mit. So schmeckt es am besten.`
      : 'Alle essen mit. So schmeckt es am besten.';
  }
  // while one rests on a seat (gg/gg_verweilen.js) the row of buttons is away: „Essen“ stands in its bar, E does it
  function amPlatz() {
    const t = PLAY.seat && !spielt() ? naheTeller() || inHand() : null;
    return t && t.rest > 0.02 && t.g.art !== 'strauss' ? t : null;
  }
  const MESSER =
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.2 3v4.2a1.9 1.9 0 0 0 3.8 0V3M8.1 9.2V17M13.4 17V3c1.7 1 2.4 3 2.4 5.6 0 1.5-.7 2.3-2.4 2.3"/></svg>';
  let angemeldet = false;
  function anVerweilen() {
    const V = window.GGVERWEILEN;
    if (angemeldet || !V || !V.teil) return;
    angemeldet = true;
    V.teil({
      id: 'essen',
      order: 4,
      knopf: k => {
        const t = amPlatz();
        return t ? k('essen', MESSER, t.g.art === 'tee' ? 'Trinken' : 'Essen', t.g.name + ' (E)') : '';
      },
      klick: id => id === 'essen' && !!amPlatz() && (iss(amPlatz()), true),
      taste: k => k === 'e' && !!amPlatz() && (iss(amPlatz()), true),
    });
  }
  // ---------------- every frame ----------------
  const blick = { um: null, t: null, x: 0, y: 0, yaw: 0, pitch: 0, d: false };
  let gezeigt = null; // the place the ring lies on
  // something ripe is in reach: E picks it, and that is what the one hint says (Q sets down all the same)
  const pflueckt = () => {
    const b = PLAY.best;
    return !!b && b.id === 'ggernte' && b.prio > 0;
  };
  const gleich = () =>
    blick.d === CAM3.on &&
    abs(blick.x - P.x) + abs(blick.y - P.y) < 0.01 &&
    abs(blick.yaw - P.yaw) + abs(blick.pitch - P.pitch) < 0.4;
  let schau = 0,
    dampfT = 0,
    war = '',
    stuetze = 0,
    fehlt = 0;
  KERN.tick(dt => {
    const z = S.zug;
    if (z) {
      z.t += dt;
      const k = min(1, z.t / z.d),
        e = glatt(k);
      let n = z.nach,
        r1 = z.r1;
      if (z.arm) {
        const o = z.arm();
        n = o.p;
        r1 = o.r;
      }
      if (z.obj) {
        z.obj.visible = true;
        z.obj.position.lerpVectors(z.von, n, e);
        z.obj.position.y += sin(e * PI) * 0.07;
        let d = r1 - z.r0;
        d = d - round(d / (2 * PI)) * 2 * PI;
        z.obj.rotation.set(0, z.r0 + d * e, 0);
      }
      markDirty(k >= 1);
      if (k >= 1) {
        S.zug = null;
        if (z.ende) safe(z.ende);
      }
    }
    const t = traegt(),
      h = inHand();
    G.U.voll = !!h && P.mode === 'walk' && !CAM3.on;
    if (h && h.m && !z) {
      const da = P.mode === 'walk';
      if (h.m.visible !== da) {
        h.m.visible = da;
        markDirty(true);
      }
      if (da) {
        gang += (P.speed || 0) * dt * 3.2;
        const s = cam.position.x.toFixed(3) + cam.position.y.toFixed(3) + cam.position.z.toFixed(3) + P.yaw.toFixed(2);
        if (s !== war) {
          war = s;
          const o = handPlatz();
          h.m.position.copy(o.p);
          h.m.rotation.set(0, o.r, 0);
          markDirty();
        }
        if (!spielt()) hand(dt);
      }
    }
    // what one could set it on
    const frei = !!t && P.mode === 'walk' && !PLAY.seat && !PLAY.hold && !spielt() && !z && !imWeg();
    if (!frei) {
      blick.um = null;
      if (S.zeig || S.ziel) {
        S.ziel = null;
        S.zeig = false;
        ring(null);
      }
    } else {
      S.ruhig = (P.speed || 0) > 1.1 ? 0 : S.ruhig + dt;
      schau -= dt;
      const da = S.ruhig > 0.18 && safe(() => A.takt(2), false);
      // looked for anew only when one moved, turned or something else was gathered
      if (da && schau <= 0 && !(A.um === blick.um && t === blick.t && gleich())) {
        schau = 0.13;
        Object.assign(blick, { um: A.um, t, x: P.x, y: P.y, yaw: P.yaw, pitch: P.pitch, d: CAM3.on });
        S.ziel = safe(() => ziele(false), null);
      }
      if (S.ziel && (S.ruhig <= 0.18 || (!da && hypot(blick.x - P.x, blick.y - P.y) > 0.7))) S.ziel = blick.um = null;
      // on a top always, on the ground only when one looks down to it – and not while something ripe waits for the hand
      const an = !!S.ziel && (S.ziel.art === 'platte' || P.pitch < -33) && !pflueckt();
      if (an !== S.zeig || (an && S.ziel !== gezeigt)) {
        S.zeig = an;
        gezeigt = S.ziel;
        ring(an ? S.ziel : null, form(t === KORB ? null : t));
      }
    }
    // a hot dish steams while one is near
    dampfT -= dt;
    if (dampfT <= 0) {
      dampfT = 0.55;
      for (const q of L) {
        if (q.rest <= 0.02 || !dampft(q) || q.heiss <= 0) continue;
        q.heiss -= 0.55;
        const m = q.m && q.m.position;
        if (m && P.mode === 'walk' && hypot(P.x - m.x, P.y + m.z) < 7)
          KU.B.dampfe(v3(m.x, m.y + (q.g.art === 'tee' ? 0.14 : 0.06), m.z), 1, 0.55);
      }
    }
    if (!angemeldet) anVerweilen();
    // is what it stands on still there (looked after once in a while, near by)
    stuetze -= dt;
    if (stuetze <= 0) {
      stuetze = 1.1;
      safe(halteFest);
    }
  }, 'gg/gg_korb');
  // what stood on a table that is gone sinks down
  function halteFest() {
    if (P.mode !== 'walk' || S.zug || spielt() || (P.speed || 0) > 0.6) return;
    const D = [
      ...(G.U.steht && G.U.steht.art !== 'boden' ? [G.U.steht] : []),
      ...L.filter(t => !t.hand && t.art !== 'boden'),
    ].filter(o => hypot(o.x - P.x, o.y - P.y) < 1.7);
    if (!D.length) return void (fehlt = 0);
    if (!A.takt(1.5)) return void (stuetze = 0);
    for (const o of D) {
      const u = A.unter(o.x, o.y, o.z);
      if (!u || u.z > o.z - 0.05) continue;
      // (things load one after the other: only what is missing for a while is gone)
      if (++fehlt < 5) return A.vergiss();
      fehlt = 0;
      o.z = u.z;
      if (u.boden) o.art = 'boden';
      if (o.g) stell(o);
      else G.korbSteht();
      speichere();
      markDirty(true);
      return;
    }
    fehlt = 0;
  }
  // ---------------- as it was left ----------------
  // before the front door of the bungalow, where the rack stands, too: for a basket from before it could be set down
  function heimPlatz() {
    const b = BLD.bungalow,
      w = worldOf(b, b.L / 2 + 0.5, 1.75);
    return { x: w[0], y: w[1], z: KERN.ground(w[0], w[1]), a: ((90 - b.az) * PI) / 180 + 0.3, art: 'boden' };
  }
  function lade() {
    const Z = G.Z;
    for (const t of L.splice(0)) if (t.m) t.m.removeFromParent();
    if (!G.U.trage) G.U.steht = Z.steht ? lies(Z.steht) : null;
    for (const q of Z.teller || []) {
      const g = GPGERICHTE.rein(q.g);
      if (!g) continue;
      const t = Object.assign({ g, rest: q.rest, heiss: 0, m: null, hand: false }, lies(q));
      // (what was in the hand when the page closed stands by the basket)
      if (q.hand && L.some(o => o.hand)) continue;
      t.hand = !!q.hand;
      L.push(t);
      male(t);
    }
    if (!G.U.steht && !G.U.trage && Z.korb.length) G.U.steht = heimPlatz(); // (from before it could be set down)
    G.korbSteht();
  }
  // closed with the basket on the arm: it stands beside where one stood
  window.addEventListener('pagehide', () => {
    if (G.U.trage && P.mode === 'walk') {
      const a = (P.yaw * PI) / 180,
        x = P.x - cos(a) * 0.45,
        y = P.y + sin(a) * 0.45;
      G.U.steht = { x, y, z: A.boden(x, y), a: -a, art: 'boden' };
    }
    const h = inHand();
    if (h) {
      const a = (P.yaw * PI) / 180;
      Object.assign(h, {
        hand: false,
        x: P.x + sin(a) * 0.5,
        y: P.y + cos(a) * 0.5,
        z: A.boden(P.x + sin(a) * 0.5, P.y + cos(a) * 0.5),
        a: -a,
        art: 'boden',
      });
    }
    speichere();
    G.sofort();
  });
  safe(lade);
  return {
    S,
    L,
    KORB,
    EL,
    ab,
    korbNehmen,
    teller,
    nimm,
    weg,
    iss,
    male,
    lade,
    speichere,
    schaut,
    traegt: () => (inHand() ? 'teller' : G.U.trage ? 'korb' : ''),
    heimPlatz,
    // the basket comes back to the arm from wherever it stands
    holen: () => {
      G.U.steht = null;
      G.U.trage = true;
      speichere();
      markDirty(true);
    },
    set kueche(k) {
      S.kueche = k;
    },
    get kueche() {
      return S.kueche;
    },
    zustand: () => ({
      traegt: inHand() ? 'teller' : G.U.trage ? 'korb' : '',
      steht: G.U.steht ? Object.assign({}, G.U.steht) : null,
      ziel: S.ziel ? { x: S.ziel.x, y: S.ziel.y, z: S.ziel.z, art: S.ziel.art } : null,
      hinweis: S.zeig,
      teller: L.map(t => ({
        name: t.g.name,
        art: t.g.art,
        rest: t.rest,
        hand: t.hand,
        x: t.x,
        y: t.y,
        z: t.z,
        wo: t.art,
      })),
      n: S.n,
      sammeln: A.S,
    }),
  };
})();
window.GGKORB = GGKORB;
