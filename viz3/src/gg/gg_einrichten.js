// ===================== feat/garten-innen: furnishing in the mode „Garten gestalten“ (GGEINR) =====================
// Falko, 3.12.2026: „… bis auf die Inneneinrichtung möglich sein, den Garten zu gestalten … sowohl beim Begehen als auch bei der
// Draufsicht“. Target picture: docs/plans/garten_gestalten/3-innen.jpg.
// - A section of the properties for a chosen building that is furnished (gbau/gb_innen.js): the set as chips, how many things and what
//   they cost roughly (beside the building's own cost), the adviser's notes about the room, „Einrichten“.
// - „Einrichten“: the building close by in the Vogelblick without its roof and ceiling (stand-ins built from the same parts, like
//   gg/gg_aufbau.js does for the phases – the building's own meshes rest meanwhile), the library's shelf „Einrichtung“ opens: the kinds of
//   things as chips, the things that fit into this building; a card arms ('moebel', id).
// - Setting: with a thing armed a click on the floor of a building sets it (GBINNEN.stelle: wall things to the nearest wall, small things
//   onto the table, shelf or bench under the pointer, hanging things to the ceiling); it stays armed, Esc ends. On foot the thing stands
//   as a translucent preview where the crosshair meets floor or wall, the wheel turns it, a click sets it.
// - Choosing: a click on a thing from above, or E on it on foot → GG.waehle('moebel', '<item id>:<index>'); its section: name, size,
//   price, turn, to the wall, similar things to swap for, remove; drag to move, arrow keys 10 cm, R turns, Entf removes.
// Every change is one step of the one undo (GBAU.setOpt(id, 'moebel', list)). Nothing before the mode: the frame's queue only registers;
// listeners act only while the mode is on.
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cam, stage, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { applyCam, topAz } from '../game/camera.js';
import { PLAY } from '../game/play.js';
import { toast } from '../audio/audio.js'; // v25-haerte
import { GBKAT } from '../gbau/gb_katalog.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GBPFLASTER } from '../gbau/gb_pflaster.js'; // v65-dinge
import { GGDINGE } from './gg_dinge.js';
import { GGINNEN } from './gg_innen.js';
import { GGWAND } from './gg_dinge_wand.js'; // natur-aussen
import { GGAR } from './gg_ansicht_rein.js';
import { GBRAEUME } from '../gbau/gb_innen_saetze.js'; // natur-innen
import { GGINNENRAUM } from './gg_innen_raum.js'; // natur-innen: ready rooms, walls and floor in the properties
export const GGEINR = (() => {
  const S = { schnitt: 0, ms: 0, gesetzt: 0, gewaehlt: 0, gezogen: 0 };
  const ST = { id: 0, kat: '', cut: null, down: null, drag: null, geist: null, gaz: null, hin: false };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const de = (v, n = 2) =>
    (+v)
      .toFixed(n)
      .replace('.', ',')
      .replace(/,(\d)0$/, ',$1');
  const eur = v => Math.round(v).toLocaleString('de-DE') + ' €';
  const item = id => GBAU.state.items.find(q => q.id === id) || null;
  const LIVE = id => GB3D.LIVE.get(id) || null;
  // feat/einrichtung-draussen (Falko, 20.12.2026: „Obwohl es hier die Kategorie ‚draußen‘ gibt, können diese Objekte (wie z. B.
  // Hängematten) nur innen platziert werden“): a thing for outdoors that stands on the floor may also stand on free ground – as a thing
  // of its own in the garden (gbau/gb_katalog.js 'ding': no shell, the thing is its furnishing). Such things are chosen, moved, turned and
  // removed like any planned thing (gg/gg_griff.js by their outline); the furnishing leaves them alone.
  const frei = id => {
    const it = item(id);
    return !!it && it.typ === 'ding';
  };
  const draussen = d => {
    const t = GBINNEN.ding(d);
    // natur-aussen: also what usually leans on a wall but stands on its own (a bench)
    // (v25-haerte: and every small thing for outdoors, not only those marked boden – a watering can, a bucket, a flower pot, a basket, a cushion lay on the
    // shelf „draußen“, and a click on the lawn did nothing)
    return (
      !!t &&
      Array.isArray(t.passt) &&
      t.passt.includes('draussen') &&
      (!(t.wand && (t.hoch || t.lehnt)) || GGWAND.haengt(t)) && // natur-aussen: a lamp, a wreath on the wall of a house
      !t.decke
    );
  };
  // v25-haerte: a click that cannot set the thing says where it goes instead of doing nothing
  function sagWo(d) {
    const t = GBINNEN.ding(d);
    if (!t) return;
    // on foot it goes where one looks, eight metres at most: whoever looks further away is told to come nearer, not to build a house for it
    if (sicht() === 'fuss' && draussen(d))
      return toast(
        `${t.name}: ` +
          (GGWAND.haengt(t)
            ? 'hängt an der Wand. Näher an eine Hauswand gehen und auf sie schauen.'
            : 'Das ist zu weit weg. Näher herangehen oder tiefer schauen.'),
        4200
      );
    const wo = t.decke
        ? 'hängt an der Decke'
        : t.lehnt
          ? 'lehnt an einer Wand'
          : t.wand && t.hoch
            ? 'hängt an der Wand'
            : t.klein
              ? 'steht auf Tisch, Regal oder Bank'
              : 'steht im Haus',
      haus = [...GB3D.LIVE.keys()].some(id => !frei(id) && innen(id));
    toast(
      `${t.name}: ${wo}. ` +
        (GGWAND.haengt(t)
          ? 'Setz es an eine Hauswand.'
          : haus
            ? 'Setz es in einen geplanten Raum.'
            : 'Dafür zuerst ein Haus aus dem Regal „Bauten“ setzen, dann dort hinein.'),
      4200
    );
  }
  // where a ray meets the ground: [x, y, z] in the plan's frame, or null
  const bodenHoehe = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  const bodenPunkt = rc =>
    rc
      ? GGAR.strahlBoden(
          [rc.ray.origin.x, -rc.ray.origin.z, rc.ray.origin.y],
          [rc.ray.direction.x, -rc.ray.direction.z, rc.ray.direction.y],
          bodenHoehe,
          600
        )
      : null;
  // natur-aussen: where a thing goes under this ray: on the ground, or – a lamp, a wreath – on the wall of a house (.wand)
  const ort = (d, rc) => (GGWAND.haengt(GBINNEN.ding(d)) ? rc && GGWAND.unter(rc, GBINNEN.ding(d)) : bodenPunkt(rc));
  // its front towards a point (the walker, the camera): compass-like as the planned things turn (90 = front to the north)
  const zuMir = (g, px, py) => ((((Math.atan2(px - g[0], py - g[1]) * 180) / Math.PI + 90) % 360) + 360) % 360;
  // v65-dinge: a car stands along the way or under the roof it is set on, its front to whoever sets it; everything else looks at him
  const richte = (d, g, px, py) => {
    const az = zuMir(g, px, py),
      t = (GBINNEN.ding(d) || {}).laengs && !g.wand && GBPFLASTER.laengs(GBAU.state.items, g[0], g[1]);
    if (!t) return az;
    const [a, b] = [1, -1].map(s => zuMir(g, g[0] + s * t[0], g[1] + s * t[1]));
    return Math.cos(((a - az) * Math.PI) / 180) >= 0 ? a : b;
  };
  // what a thing on its own is in the plan (gg/gg_familie_tausch.js asks too)
  function freiO(d) {
    const m = GBINNEN.ding(d).mass || [0.8, 0.8, 0.8],
      r1 = v => Math.round(v * 10) / 10;
    return {
      w: r1(Math.max(0.3, m[0] + 0.2)),
      d: r1(Math.max(0.3, m[2] + 0.2)),
      h: r1(Math.max(0.2, m[1])),
      moebel: [{ d, x: 0, y: 0, az: 90 }],
    };
  }
  function setzeFrei(d, x, y, az, wand) {
    const t = GBINNEN.ding(d);
    if (!t) return 0;
    const r1 = v => Math.round(v * 10) / 10,
      o = freiO(d);
    if (wand) {
      // natur-aussen: exactly on its wall (the garden's grid is 10 cm – the rest stands in the thing's own frame), at its height
      az = Math.round(wand.az);
      const a = (az * Math.PI) / 180,
        dx = x - r1(x),
        dy = y - r1(y);
      o.moebel[0] = {
        d,
        x: +(dx * Math.sin(a) + dy * Math.cos(a)).toFixed(2),
        y: +(dy * Math.sin(a) - dx * Math.cos(a)).toFixed(2),
        az: 90,
        z: +wand.z.toFixed(2),
      };
    }
    const id = GBAU.add('ding', r1(x), r1(y), { az: Math.round(az) % 360, o });
    if (id) {
      S.gesetzt++;
      KERN.emit('gginnen:gesetzt', { id, d, i: 0, frei: true });
    }
    return id;
  }
  const innen = id => {
    const L = LIVE(id);
    if (L && L.B.innen) return L.B.innen;
    const it = item(id),
      B = it && GBAU.built(it);
    return B && B.innen ? B.innen : null;
  };
  const gg = () => window.GG || null;
  const an = () => !!(gg() && GG.on);
  const selM = () => {
    const s = gg() && GG.sel;
    if (!s || s.art !== 'moebel') return null;
    const [id, i] = String(s.id).split(':').map(Number);
    return Number.isFinite(id) && Number.isFinite(i) ? { id, i } : null;
  };
  const armM = () => (gg() && GG.armiert && GG.armiert.art === 'moebel' ? GG.armiert.id : null);
  // the building the furnishing is about: the one being furnished, else the chosen one (if it can be furnished)
  function bauJetzt() {
    if (ST.id && item(ST.id)) return ST.id;
    const s = gg() && GG.sel;
    if (s && s.art === 'bau' && item(s.id) && GBINNEN.art(item(s.id).typ)) return s.id;
    const m = selM();
    return m ? m.id : 0;
  }
  // ---------------- changing the list: one undo step each ----------------
  function aendere(id, fn) {
    const I = innen(id);
    if (!I) return false;
    const L = I.liste.map(e => Object.assign({}, e)),
      r = fn(L);
    if (r === false) return false;
    GBAU.setOpt(id, 'moebel', L);
    // the building was built anew at once (GB3D.sync): the things and the cut follow in the same frame
    GGINNEN.lade(id);
    if (ST.cut) schnitt(ST.id);
    markDirty(true);
    return true;
  }
  function satz(id, s) {
    const f = () => {
      if (Array.isArray(item(id).o.moebel)) GBAU.setOpt(id, 'moebel', null);
      GBAU.setOpt(id, 'einr', s);
    };
    if (gg() && GG.verlauf && GG.verlauf.gruppe) GG.verlauf.gruppe('Einrichtung ' + (GBINNEN.SATZNAME[s] || s), f);
    else f();
    GGINNEN.lade(id);
    if (ST.cut) schnitt(ST.id);
  }
  // ---------------- the building without roof and ceiling (stand-ins from its own parts) ----------------
  function ohneDach(L) {
    const zE = L.B.innen.raum.zf + L.B.o.h,
      bottom = p =>
        p.t === 'box'
          ? p.a[4]
          : p.t === 'prism'
            ? Math.min(...p.poly.map(q => q[1]))
            : p.t === 'pipe'
              ? p.ax === 'z'
                ? p.c[2] - p.len / 2
                : p.c[2] - p.r
              : p.t === 'ball'
                ? p.c[2] - p.r
                : p.t === 'stab'
                  ? Math.min(p.von[2], p.bis[2])
                  : 0;
    return L.B.parts.filter(
      p =>
        p.ph !== 4 &&
        p.ph !== 5 &&
        !(p.ph === 7 && p.m === 'zink') &&
        !p.decke &&
        bottom(p) < zE - 0.01 &&
        // the flue goes up through the roof
        !(p.t === 'pipe' && p.ax === 'z' && p.c[2] + p.len / 2 > zE + 0.3)
    );
  }
  // natur-innen: crowns that hang over the room, or stand between it and the eye, would hide it like the roof does: not drawn for as long
  function kronen(L) {
    const B = window.GBBEST;
    if (!B || !B.luft) return;
    const R = L && L.B.innen.raum,
      nah = R ? Math.hypot(R.w, R.d) / 2 + 2.5 : 0;
    B.luft(
      L
        ? [...(window.BAUMREG || new Map()).keys()].filter(idx => {
            const t = B.baum(idx);
            return t && Math.hypot(t.x - L.it.x, t.y - L.it.y) < nah + t.r;
          })
        : null
    );
  }
  function schnittWeg(restore = true, weiter = false) {
    const C = ST.cut;
    if (!C) return;
    if (restore) for (const [c, v] of C.seen) c.visible = v;
    if (C.group.parent) C.group.parent.remove(C.group);
    for (const m of C.group.children) m.geometry.dispose();
    ST.cut = null;
    if (!weiter) kronen(null); // natur-innen
    markDirty(true);
  }
  function schnitt(id) {
    const L = LIVE(id);
    if (ST.cut && ST.cut.L === L) return;
    const da = !!L && !L.own && !!L.B.innen;
    schnittWeg(!!(ST.cut && ST.cut.L && ST.cut.L.group.parent), da);
    if (!da) return;
    kronen(L); // natur-innen
    const t0 = performance.now(),
      by = new Map(),
      group = new THREE.Group();
    for (const p of ohneDach(L)) {
      if (!by.has(p.m)) by.set(p.m, []);
      by.get(p.m).push(GB3D.geoOf(p));
    }
    for (const [m, list] of by) {
      const g = list.length > 1 ? BufferGeometryUtils.mergeGeometries(list, false) : list[0];
      if (list.length > 1) for (const q of list) q.dispose();
      if (!g) continue;
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, GB3D.mat(m, L.B.o)),
        glass = m === 'glas';
      mesh.castShadow = false;
      mesh.receiveShadow = !glass;
      if (glass) mesh.renderOrder = 2;
      mesh.userData.gbau = id;
      group.add(mesh);
    }
    group.name = 'gginnen-schnitt:' + id;
    const seen = new Map();
    for (const c of L.group.children) {
      if (c.name && (c.name.startsWith('gginnen:') || c.name.startsWith('gbau-aufbau:'))) continue;
      seen.set(c, c.visible);
      c.visible = false;
    }
    L.group.add(group);
    ST.cut = { id, L, group, seen };
    S.schnitt++;
    S.ms = +(performance.now() - t0).toFixed(1);
    markDirty(true);
  }
  // ---------------- „Einrichten“ ----------------
  function start(id) {
    const it = item(id),
      L = LIVE(id);
    if (!it || !L || !L.B.innen) return false;
    if (window.GBAUFBAU && GBAUFBAU.stand && GBAUFBAU.stand().id === id) GBAUFBAU.zeige(id, null);
    ST.id = id;
    GGINNEN.lade(id);
    const R = L.B.innen.raum,
      g = L.gz + R.zf,
      r = Math.max(R.w, R.d + R.ver) * 1.25 + 3.2,
      c = GB3D.toSite(L.r, 0, R.ver / 2);
    if (gg()) {
      if (sicht() !== 'vogel') GG.ansicht('vogel');
      // after the workplace's opening flight the camera can be in the Vogelblick while GBAU's view still says „plan“ (its plan overlay
      // then takes the clicks): GBAU's own switch sets the view right before the camera goes to the room
      else if (GG.ansichtNow() !== 'vogel' && !document.body.dataset.ggFlug && window.GBAU && GBAU.view)
        GBAU.view('3d');
      GG.schau(c[0], c[1], g + 0.5, r, 58, it.az - 90 + 24);
      if (GG.bibliothek.zeige) GG.bibliothek.zeige('einrichtung');
    }
    schnitt(id);
    KERN.emit('gginnen:einrichten', { id, an: true });
    neu();
    return true;
  }
  function stop() {
    if (!ST.id) return;
    const id = ST.id;
    ST.id = 0;
    schnittWeg();
    geistWeg();
    if (armM() && gg()) GG.arm(null);
    KERN.emit('gginnen:einrichten', { id, an: false });
    neu();
  }
  const neu = () => gg() && GG.neu && GG.neu();
  // the view the camera is in (the frame's name follows GBAU's view, which the opening flight of the workplace can leave at „plan“
  // while the camera looks from the Vogelblick)
  const sicht = () => (P.mode === 'orbit' ? 'vogel' : P.mode === 'walk' ? 'fuss' : 'plan');
  // ---------------- rays: the pointer or the crosshair on the floor of a building, on its things ----------------
  const RC = new THREE.Raycaster(),
    V2 = new THREE.Vector2();
  function strahl(e) {
    // (the frame loop sets the camera only after the per-frame callbacks: on foot it is set here, where the walker looks now)
    if (!e && P.mode === 'walk') applyCam();
    cam.updateMatrixWorld();
    if (!e) {
      V2.set(0, 0);
    } else {
      const cv = stage.querySelector('canvas') || stage,
        r = cv.getBoundingClientRect();
      V2.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
    }
    RC.setFromCamera(V2, cam);
    return RC;
  }
  // site → the building's frame
  const zuLokal = (L, x, y) => {
    const r = L.r,
      dx = x - r.cx,
      dy = y - r.cy;
    return [dx * r.c + dy * r.s, -dx * r.s + dy * r.c];
  };
  const imBau = (R, lx, ly, m = 0) =>
    (Math.abs(lx) <= R.hw + m && Math.abs(ly) <= R.hd + m) ||
    (!!R.veranda &&
      lx >= R.veranda[0] - m &&
      lx <= R.veranda[1] + m &&
      ly >= R.veranda[2] - m &&
      ly <= R.veranda[3] + m);
  // the ray in a building's frame: origin (z above its floor) and direction
  function lokalStrahl(L, rc) {
    const o = rc.ray.origin,
      dir = rc.ray.direction,
      [ox, oy] = zuLokal(L, o.x, -o.z);
    return {
      ox,
      oy,
      oz: o.y - (L.gz + L.B.innen.raum.zf),
      dx: dir.x * L.r.c + -dir.z * L.r.s,
      dy: -dir.x * L.r.s + -dir.z * L.r.c,
      dz: dir.y,
    };
  }
  // what small things stand on: the shelf's boards, the sauna's benches, the tops of tables (and of whatever is lower than 1,3 m)
  function flaechen(I) {
    const R = I.raum,
      out = R.regal.map(q => ({ r: q.r, z: q.z }));
    if (R.baenke) {
      const B = R.baenke;
      out.push(
        { r: [B.x0, B.x1, B.u0, B.u0 + B.ud], z: B.zo },
        { r: [B.x0, B.x1, B.u0 + B.ud, B.u0 + B.ud + B.ld], z: B.zu }
      );
    }
    for (const e of I.liste) {
      const d = GBINNEN.ding(e.d);
      if (!d || d.klein || d.decke || GBINNEN.flach(d) || d.wand) continue;
      const h = GBINNEN.huelle(e, R);
      if (h[5] < 1.3 && h[5] > 0.25) out.push({ r: h.slice(0, 4), z: h[5] });
    }
    return out;
  }
  // where a ray meets a furnished building: a surface for a small thing, the floor, from inside also a wall (on foot) –
  // { t, lx, ly } in its frame, or null
  function trifft(L, rc, d, waende) {
    const I = L.B.innen,
      R = I.raum,
      S = lokalStrahl(L, rc);
    let best = null;
    const nimm = (t, ok) => {
      if (!(t > 0) || (best && t >= best.t)) return;
      const lx = S.ox + S.dx * t,
        ly = S.oy + S.dy * t;
      if (ok(lx, ly)) best = { t, lx, ly };
    };
    if (S.dz < -1e-4) nimm(-S.oz / S.dz, (x, y) => imBau(R, x, y, 0.02));
    if (d && d.klein && S.dz < -1e-4)
      for (const f of flaechen(I))
        nimm((f.z - S.oz) / S.dz, (x, y) => x >= f.r[0] && x <= f.r[1] && y >= f.r[2] && y <= f.r[3]);
    if (waende)
      for (const [dd, p, lim, ax] of [
        [S.dx, S.ox, R.hw, 0],
        [S.dy, S.oy, R.hd, 1],
      ])
        if (Math.abs(dd) > 1e-4) {
          const t = ((dd > 0 ? lim : -lim) - p) / dd;
          nimm(t, (x, y) => (ax ? Math.abs(x) <= R.hw + 0.01 : Math.abs(y) <= R.hd + 0.01));
        }
    if (best) {
      best.lx = Math.max(-R.w / 2, Math.min(R.w / 2, best.lx));
      best.ly = Math.max(-R.d / 2, Math.min(R.d / 2 + R.ver, best.ly));
    }
    return best;
  }
  // the point under the ray in a furnished building (the one given first): { id, L, lx, ly, d } or null; d: the thing to set
  function boden(rc, nur, ding) {
    let best = null;
    const ids = nur ? [nur] : [...GB3D.LIVE.keys()];
    for (const id of ids) {
      const L = LIVE(id);
      if (!L || L.own || !L.B.innen || frei(id)) continue;
      const h = trifft(L, rc, ding ? GBINNEN.ding(ding) : null, false);
      if (h && (!best || h.t < best.d)) best = { id, L, lx: h.lx, ly: h.ly, d: h.t };
    }
    return best;
  }
  // on foot: where the crosshair meets the room one stands in – a surface, the floor or a wall (within 8 m)
  function zielZuFuss(id, ding) {
    const L = LIVE(id);
    if (!L || !L.B.innen) return null;
    const h = trifft(L, strahl(null), GBINNEN.ding(ding), true);
    return h && h.t < 8 ? { id, L, lx: h.lx, ly: h.ly } : null;
  }
  // the thing under the pointer: { id, i, g } (on foot only within reach: 3 m)
  function dingUnter(rc) {
    const list = [];
    for (const E of GGINNEN.ALL.values()) if (E.group.visible && E.group.parent) list.push(E.group);
    if (!list.length) return null;
    const h = rc.intersectObjects(list, true)[0];
    if (!h || (P.mode === 'walk' && h.distance > 3)) return null;
    let o = h.object;
    while (o && !(o.userData && o.userData.innen)) o = o.parent;
    let grp = o;
    while (grp && !(grp.name && grp.name.startsWith('gginnen:'))) grp = grp.parent;
    if (!o || !grp || frei(+grp.name.split(':')[1])) return null;
    return { id: +grp.name.split(':')[1], i: o.userData.innen.i, g: o, p: h.point };
  }
  // ---------------- setting ----------------
  function setze(id, d, lx, ly, az) {
    const it = item(id),
      I = innen(id);
    if (!it || !I) return null;
    const p = GBINNEN.stelle(it.typ, it.o, d, lx, ly, I.liste, az);
    if (!p) return null;
    aendere(id, L => {
      L.push(p);
    });
    S.gesetzt++;
    KERN.emit('gginnen:gesetzt', { id, d, i: innen(id).liste.length - 1 });
    return p;
  }
  // ---------------- a chosen thing ----------------
  function waehle(id, i) {
    if (!gg()) return;
    GG.waehle('moebel', id + ':' + i);
    S.gewaehlt++;
  }
  function dreh(id, i, d) {
    return aendere(id, L => {
      if (!L[i]) return false;
      const dd = GBINNEN.ding(L[i].d);
      L[i].az = (((Math.round(L[i].az + d) % 360) + 360) % 360) | 0;
      // a wall thing turned away from the wall stands in the room on its own: keep it at the wall
      if (dd && dd.wand && dd.hoch) return false;
    });
  }
  function schiebe(id, i, dx, dy) {
    return aendere(id, L => {
      if (!L[i]) return false;
      L[i].x = Math.round((L[i].x + dx) * 100) / 100;
      L[i].y = Math.round((L[i].y + dy) * 100) / 100;
    });
  }
  function anWand(id, i) {
    const it = item(id),
      I = innen(id);
    if (!it || !I || !I.liste[i]) return false;
    const e = I.liste[i],
      R = I.raum,
      d = GBINNEN.ding(e.d),
      w = { h: e.y + R.hd, v: R.hd - e.y, l: e.x + R.hw, r: R.hw - e.x },
      k = Object.keys(w).sort((a, b) => w[a] - w[b])[0],
      hy = d.mass[2] / 2 + 0.01;
    const p = { d: e.d, z: e.z || 0, az: GBINNEN.WANDAZ[k] };
    if (k === 'h' || k === 'v') Object.assign(p, { x: e.x, y: k === 'h' ? -R.hd + hy : R.hd - hy });
    else Object.assign(p, { y: e.y, x: k === 'l' ? -R.hw + hy : R.hw - hy });
    return aendere(id, L => {
      L[i] = Object.assign({}, p, { x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100 });
    });
  }
  function entferne(id, i) {
    const ok = aendere(id, L => {
      if (!L[i]) return false;
      L.splice(i, 1);
    });
    if (ok && gg()) GG.waehle('bau', id);
    return ok;
  }
  function tausche(id, i, d2) {
    return aendere(id, L => {
      if (!L[i] || !GBINNEN.ding(d2)) return false;
      L[i] = Object.assign({}, L[i], { d: d2 });
    });
  }
  // ---------------- the ring under the chosen thing (one mesh, one shared material of the common kind) ----------------
  let RING = null;
  function ring() {
    const m = selM(),
      E = m && GGINNEN.ALL.get(m.id),
      t = E && E.things.find(q => q.i === m.i);
    if (!t || !t.g || !an()) {
      if (RING && RING.parent) {
        RING.parent.remove(RING);
        markDirty();
      }
      return;
    }
    if (!RING) {
      const g = new THREE.RingGeometry(0.92, 1, 40);
      g.rotateX(-Math.PI / 2);
      RING = new THREE.Mesh(g, plain({ color: 0xf4c542, emissive: 0xf4c542, emissiveIntensity: 0.8, roughness: 1 }));
      RING.name = 'gginnen-ring';
      RING.renderOrder = 3;
    }
    const d = t.d,
      R = E.L.B.innen.raum,
      rr = Math.max(d.mass[0], d.mass[2]) * 0.62 + 0.06;
    if (RING.parent !== E.L.group) E.L.group.add(RING);
    RING.position.set(t.e.x, R.zf + 0.012, -t.e.y);
    RING.scale.setScalar(rr);
    markDirty();
  }
  // ---------------- the preview on foot (a translucent copy at the crosshair; the wheel turns it) ----------------
  let GEISTMAT = null;
  function geistWeg() {
    if (ST.geist && ST.geist.g) {
      const g = ST.geist.g;
      if (g.parent) g.parent.remove(g);
    }
    ST.geist = null;
    markDirty();
  }
  function geistLaden(d) {
    if (!ST.geist || ST.geist.d !== d) {
      geistWeg();
      ST.geist = { d, g: null, wait: true, p: null };
      const G0 = ST.geist,
        dd = GBINNEN.ding(d),
        fertig = g => {
          if (ST.geist !== G0 || !g) return;
          if (!GEISTMAT) GEISTMAT = plain({ color: 0xf4c542, transparent: true, opacity: 0.45, depthWrite: false });
          g.traverse(m => {
            if (m.isMesh) {
              m.material = GEISTMAT;
              m.castShadow = false;
              m.receiveShadow = false;
              m.renderOrder = 3;
            }
          });
          g.name = 'gginnen-geist';
          G0.g = g;
          G0.wait = false;
        };
      if (dd && dd.bau === 'innen') {
        const g = new THREE.Group();
        for (const p of GBINNEN.teile(d)) g.add(new THREE.Mesh(GB3D.geoOf(p)));
        fertig(g);
      } else GGDINGE.bau(d, fertig, { schatten: false });
    }
    return ST.geist;
  }
  // feat/einrichtung-draussen: the preview on free ground at g ([x, y, z]), or away (null)
  function geistFrei(d, g, az) {
    const G0 = geistLaden(d);
    if (!g) {
      if (G0.g && G0.g.parent) G0.g.parent.remove(G0.g);
      G0.p = null;
      return;
    }
    if (g.wand) az = g.wand.az; // natur-aussen
    G0.p = { frei: true, x: +g[0].toFixed(2), y: +g[1].toFixed(2), az: Math.round(az), wand: g.wand };
    if (!G0.g) return;
    if (G0.g.parent !== scene) scene.add(G0.g);
    G0.g.position.set(g[0], g[2], -g[1]);
    G0.g.rotation.set(0, (-(az - 90) * Math.PI) / 180, 0);
    markDirty();
  }
  function geist(d, Z) {
    const G0 = geistLaden(d);
    if (!Z) {
      if (G0.g && G0.g.parent) G0.g.parent.remove(G0.g);
      G0.p = null;
      return;
    }
    const it = item(Z.id),
      I = innen(Z.id),
      p = it && I ? GBINNEN.stelle(it.typ, it.o, d, Z.lx, Z.ly, I.liste, ST.gaz) : null;
    G0.p = p ? Object.assign({ id: Z.id }, p) : null;
    if (!G0.g || !p) return;
    if (G0.g.parent !== Z.L.group) Z.L.group.add(G0.g);
    G0.g.position.set(p.x, I.raum.zf + (p.z || 0), -p.y);
    G0.g.rotation.set(0, (-(p.az - 90) * Math.PI) / 180, 0);
    markDirty();
  }
  // ---------------- pointer and wheel (capture: before the camera and the game) ----------------
  const canvasOf = e => e.target && e.target.tagName === 'CANVAS' && stage.contains(e.target);
  // feat/einrichtung-draussen: where the pointer is over the picture (the preview on free ground follows it in the Vogelblick)
  window.addEventListener(
    'pointermove',
    e => {
      ST.maus = an() && canvasOf(e) ? { clientX: e.clientX, clientY: e.clientY } : null;
    },
    { capture: true, passive: true }
  );
  window.addEventListener(
    'pointerdown',
    e => {
      if (!an() || e.button !== 0) return;
      const v = sicht();
      if (v === 'fuss' && P.mode === 'walk') {
        if (!canvasOf(e) && !document.pointerLockElement) return;
        const d = armM();
        // nothing armed: a click on a thing in the crosshair chooses it
        if (!d) {
          const h = PLAY.seat ? null : dingUnter(strahl(null));
          if (!h) return;
          waehle(h.id, h.i);
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        // with a thing armed: a click sets the preview
        if (!ST.geist || !ST.geist.p) return void (ST.geist && !ST.geist.wait && sagWo(d)); // v25-haerte
        const q = ST.geist.p;
        if (q.frei)
          setzeFrei(d, q.x, q.y, q.az, q.wand); // natur-aussen: wand
        else setze(q.id, d, q.x, q.y, ST.gaz);
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (v !== 'vogel' || P.mode !== 'orbit' || !canvasOf(e)) return;
      ST.down = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      // pressing on the chosen thing: drag it (the camera does not turn)
      const m = selM();
      if (m && !armM()) {
        const h = dingUnter(strahl(e));
        if (h && h.id === m.id && h.i === m.i) {
          const E = GGINNEN.ALL.get(m.id),
            t = E && E.things.find(q => q.i === m.i);
          if (t && t.g) {
            ST.drag = { id: m.id, i: m.i, t, moved: false, p: null };
            e.preventDefault();
            e.stopImmediatePropagation();
          }
        }
      }
    },
    true
  );
  window.addEventListener(
    'pointermove',
    e => {
      if (!an()) return;
      const D = ST.drag;
      if (!D) return;
      e.stopImmediatePropagation();
      const B = boden(strahl(e), D.id, D.t.e.d);
      if (!B) return;
      const it = item(D.id),
        I = innen(D.id),
        e0 = I.liste[D.i];
      if (!it || !e0) return;
      const others = I.liste.filter((q, j) => j !== D.i),
        p = GBINNEN.stelle(it.typ, it.o, e0.d, B.lx, B.ly, others, GBINNEN.ding(e0.d).wand ? undefined : e0.az);
      if (!p) return;
      D.moved = true;
      D.p = p;
      D.t.g.position.set(p.x, I.raum.zf + (p.z || 0), -p.y);
      D.t.g.rotation.set(0, (-(p.az - 90) * Math.PI) / 180, 0);
      if (RING && RING.parent) RING.position.set(p.x, I.raum.zf + 0.012, -p.y);
      markDirty();
    },
    true
  );
  // the view took this pointer when it went down (a drag on the free floor turns it), so it has to hear that the pointer is up again: kept from it, the room
  // went on turning with the mouse after every thing that was set – told as gg/gg_griff.js tells it (natur-ordnung, 23.12.2026)
  const los = e => {
    e.stopImmediatePropagation();
    if (canvasOf(e))
      e.target.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, bubbles: true }));
  };
  window.addEventListener(
    'pointerup',
    e => {
      if (!an()) return;
      const D = ST.drag,
        dn = ST.down;
      ST.drag = null;
      ST.down = null;
      if (D) {
        los(e);
        if (D.moved && D.p) {
          const p = D.p;
          aendere(D.id, L => {
            L[D.i] = p;
          });
          S.gezogen++;
        }
        return;
      }
      if (!dn || sicht() !== 'vogel' || P.mode !== 'orbit') return;
      if (Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > 5 || e.timeStamp - dn.t > 600) return;
      const rc = strahl(e),
        d = armM();
      if (d) {
        const B = boden(rc, ST.id && LIVE(ST.id) ? ST.id : 0, d) || boden(rc, 0, d);
        if (!B) {
          // feat/einrichtung-draussen: a thing for outdoors on free ground stands there on its own
          const g = draussen(d) ? ort(d, rc) : null; // natur-aussen: ort
          if (!g) return sagWo(d); // v25-haerte
          const cp = cam.position;
          setzeFrei(
            d,
            g[0],
            g[1],
            ST.geist && ST.geist.p && ST.geist.p.frei ? ST.geist.p.az : richte(d, g, cp.x, -cp.z),
            g.wand // natur-aussen
          );
          los(e);
          return;
        }
        setze(B.id, d, B.lx, B.ly);
        los(e);
        return;
      }
      const h = dingUnter(rc);
      if (h) {
        waehle(h.id, h.i);
        los(e);
      } else if (selM() && boden(rc, selM().id)) {
        // a click on the free floor of the room lets the thing go (the building stays chosen)
        GG.waehle('bau', selM().id);
        los(e);
      }
    },
    true
  );
  window.addEventListener(
    'wheel',
    e => {
      if (!an() || sicht() !== 'fuss' || !armM() || !ST.geist) return;
      ST.gaz = ((((ST.gaz ?? (ST.geist.p ? ST.geist.p.az : 90)) + (e.deltaY > 0 ? 15 : -15)) % 360) + 360) % 360;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    { capture: true, passive: false }
  );
  // ---------------- per frame while the mode is on ----------------
  let acc = 0,
    lastArm = null;
  KERN.tick(dt => {
    if (!an()) {
      if (ST.id || ST.cut || ST.geist) {
        stop();
        schnittWeg();
        geistWeg();
      }
      if (RING && RING.parent) RING.parent.remove(RING);
      return;
    }
    // the cut follows its building (rebuilt by another change, undone) and the view: without roof only in the Vogelblick
    if (ST.id) {
      if (!item(ST.id)) stop();
      else if (P.mode === 'orbit') {
        if (!ST.cut || ST.cut.L !== LIVE(ST.id)) schnitt(ST.id);
      } else if (ST.cut) schnittWeg();
    }
    // on foot with a thing armed: the preview at the crosshair, in the room one stands in
    const d = armM();
    if (d && sicht() === 'fuss' && P.mode === 'walk') {
      let Z = null,
        drin = false;
      for (const [id, L] of GB3D.LIVE)
        if (L.B.innen && !frei(id)) {
          const [lx, ly] = zuLokal(L, P.x, P.y);
          if (imBau(L.B.innen.raum, lx, ly, 0.1)) {
            drin = true;
            Z = zielZuFuss(id, d);
            break;
          }
        }
      // feat/einrichtung-draussen: outside every room a thing for outdoors stands where the crosshair meets the ground (within 8 m),
      // its front to the walker; the wheel turns it
      if (!drin && draussen(d)) {
        const g = ort(d, strahl(null)); // natur-aussen: ort
        geistFrei(
          d,
          g && Math.hypot(g[0] - P.x, g[1] - P.y) < 8 ? g : null,
          ST.gaz != null ? ST.gaz : g ? richte(d, g, P.x, P.y) : 90
        );
      } else geist(d, Z);
    } else if (d && sicht() === 'vogel' && P.mode === 'orbit' && draussen(d) && ST.maus) {
      // in the Vogelblick it follows the pointer over free ground (on a furnished floor a click sets it into that room, as before)
      const rc = strahl(ST.maus),
        g = boden(rc, 0, d) ? null : ort(d, rc), // natur-aussen: ort
        cp = cam.position;
      geistFrei(d, g, g ? richte(d, g, cp.x, -cp.z) : 90);
    } else if (ST.geist) {
      geistWeg();
      ST.gaz = null;
    }
    if (d !== lastArm) {
      lastArm = d;
      ST.gaz = null;
      if (d) {
        const dd = GBINNEN.ding(d);
        GG.hinweis(
          (dd ? dd.name : 'Ding') +
            (sicht() === 'fuss'
              ? ': Klick setzt es dort, wo du hinschaust · Mausrad dreht · Esc beendet'
              : draussen(d) && !ST.id // v25-haerte
                ? `: Klick ${GGWAND.haengt(dd) ? 'auf eine Hauswand' : 'in den Garten oder in einen Raum'} setzt es · bleibt gewählt für mehr · Esc beendet`
                : ': in den Raum klicken setzt es · bleibt gewählt für mehr · Esc beendet')
        );
        ST.hin = true;
      } else if (ST.hin) {
        GG.hinweis(null);
        ST.hin = false;
      }
    }
    acc += dt;
    if (acc > 0.1) {
      acc = 0;
      ring();
    }
  }, 'gg/gg_einrichten');
  // ---------------- on foot: E on a thing chooses it – unless it is used with E (a seat, a lamp): then a click chooses it ----------------
  const benutzbar = d => (d.nutzen || []).some(n => n.art === 'sitzen' || n.art === 'liegen' || n.art === 'licht');
  // the thing in the crosshair, looked up at most every 0.15 s (the action button asks every frame)
  let blick = { t: 0, h: null };
  const imBlick = () => {
    const t = performance.now();
    if (t - blick.t > 150) blick = { t, h: dingUnter(strahl(null)) };
    return blick.h;
  };
  KERN.act({
    id: 'gginnen:waehle',
    r: 2.2,
    prio: -0.6,
    label: () => {
      if (!an() || sicht() !== 'fuss' || armM() || PLAY.seat) return null;
      const h = imBlick();
      if (!h) return null;
      const I = innen(h.id),
        e = I && I.liste[h.i],
        d = e && GBINNEN.ding(e.d);
      return d && !benutzbar(d) ? d.name + ' versetzen · drehen · entfernen' : null;
    },
    // where the thing is hit: a use right in front (a stump at the fire, a bench) stays nearer than choosing what lies behind it
    pos: () => {
      const h = imBlick();
      return h && h.p ? [h.p.x, -h.p.z, Math.max(P.feet, Math.min(P.feet + 2, h.p.y))] : [P.x, P.y, P.feet + 1];
    },
    run: () => {
      const h = dingUnter(strahl(null));
      if (h) waehle(h.id, h.i);
    },
  });
  // ---------------- the frame's parts: properties, the shelf, keys ----------------
  const KATIC = {
    sitzen: '<path d="M18 30V12h12M18 22h16v8M22 30v8M32 30v8"/>',
    tisch: '<path d="M10 18h44M16 18v20M48 18v20"/>',
    schlafen: '<path d="M8 32V18M8 26h48v6M56 32v4M8 32v4M14 26v-5h12v5"/>',
    licht: '<path d="M32 6v8M22 26l10-12 10 12zM28 30a4 4 0 0 0 8 0"/>',
    ofen: '<path d="M20 12h24v26H20zM26 20h12v10H26zM30 12V4"/>',
    regal: '<path d="M14 8v32M50 8v32M14 16h36M14 26h36M14 36h36"/>',
    pflanze: '<path d="M24 28h16l-2 12H26zM32 28c0-8-6-12-10-14M32 28c0-6 4-12 10-12"/>',
    deko: '<path d="M26 40h12M28 40c-6-8-2-22 4-26 6 4 10 18 4 26"/>',
    geraet: '<path d="M32 6v26M26 32h12l-2 10h-8z"/>',
    draussen: '<path d="M14 38V22l18-12 18 12v16M8 38h48"/>',
    feuer: '<path d="M32 8c8 8 10 13 10 18a10 10 0 0 1-20 0c0-4 2-6 4-8 1 3 3 4 4 4 2-5 0-9 2-14zM14 40h36"/>', // natur-aussen
  };
  const bild = d =>
    (window.GBBILD && window.GBBILD.url && window.GBBILD.url('moebel', d.id)) ||
    `<svg viewBox="0 0 64 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity=".7">${KATIC[d.kat] || KATIC.deko}<line x1="6" y1="41" x2="58" y2="41" stroke-width="1.2"/></svg>`;
  const wo = (I, e) => {
    const R = I.raum,
      d = GBINNEN.ding(e.d);
    if (R.veranda && e.y > R.d / 2) return 'auf der Veranda';
    if (d && d.klein && (e.z || 0) > 0.2)
      return 'auf ' + (e.z > 1 ? 'dem Brett' : e.z > 0.6 ? 'dem Tisch' : 'der Bank');
    if (d && d.decke) return 'an der Decke';
    const w = { h: e.y + R.hd, v: R.hd - e.y, l: e.x + R.hw, r: R.hw - e.x },
      k = Object.keys(w).sort((a, b) => w[a] - w[b])[0];
    if (w[k] > 0.5 || !d) return 'im Raum';
    return { h: 'an der Rückwand', v: 'an der Vorderwand', l: 'an der linken Wand', r: 'an der rechten Wand' }[k];
  };
  const notiz = n =>
    `<li class="lv-${n.lvl === 'warn' ? 'warn' : 'hint'}"><details><summary><b>${n.lvl === 'warn' ? 'Warnung' : 'Hinweis'}</b>${esc(n.text)}</summary>${n.grund ? `<small>${esc(n.grund)}</small>` : ''}</details></li>`;
  const ic = (n, s) => (gg() && GG.ic ? GG.ic(n, s) : '');
  (window.GGQ = window.GGQ || []).push(G => {
    // ---- the section of a chosen building that can be furnished ----
    G.eigenschaften.teil({
      id: 'innen',
      order: 20,
      fuer: s => s.art === 'bau' && !!item(s.id) && !frei(s.id) && !!GBINNEN.art(item(s.id).typ),
      // garten-klar: one line – „Einrichtung“, the set and how many things – until it is clicked; while the building is being
      // furnished the section stands open by itself („Fertig eingerichtet“ must be in sight)
      falt: {
        name: 'Einrichtung',
        auf: s => ST.id === s.id,
        wert(s) {
          const it = item(s.id),
            I = innen(s.id);
          if (!it || !I) return '';
          const q = GBINNEN.saetze(it.typ)
              .concat(GBINNEN.raeume(it.typ))
              .find(e => e.id === GBRAEUME.teile(I.satz).id), // natur-innen
            n = GBINNEN.kosten(I.liste).n;
          return (
            (I.satz === 'eigen' ? 'Eigene' : q ? q.name : '') +
            (n ? ` · ${n} ${n === 1 ? 'Ding' : 'Dinge'}` : ' · leer')
          );
        },
      },
      html(s) {
        const it = item(s.id),
          I = innen(s.id);
        if (!I) return '';
        const cur = I.satz,
          k = GBINNEN.kosten(I.liste),
          N = GBINNEN.pruefeR(I.raum, I.liste),
          warn = N.filter(n => n.lvl !== 'gut'),
          chips =
            GBINNEN.saetze(it.typ)
              .map(
                q =>
                  `<button type="button" class="gg-chip sm${cur === q.id ? ' on' : ''}" data-satz="${q.id}" aria-pressed="${cur === q.id}">${esc(q.name)}</button>`
              )
              .join('') + (cur === 'eigen' ? '<span class="gg-chip sm on" aria-pressed="true">Eigene</span>' : '');
        const ein = ST.id === s.id;
        return (
          `<h5 class="gg-mono">Einrichtung</h5>` +
          `<div class="gg-row" role="group" aria-label="Einrichtung">${chips}</div>` +
          GGINNENRAUM.html(it, I) + // natur-innen
          `<p class="gb-facts">${k.n ? `${k.n} ${k.n === 1 ? 'Ding' : 'Dinge'} · rund ${eur(k.eur)} (neben den Kosten des Baus)` : 'Leer – nur was eingebaut ist'}</p>` +
          (warn.length
            ? '<ul class="gb-warns">' + warn.map(notiz).join('') + '</ul>'
            : k.n
              ? `<p class="gg-note ok">${ic('check', 14)}<span>Alles hat Platz, zu jedem Sitz führt ein Weg.</span></p>`
              : '') +
          `<div class="gg-akt"><button type="button" class="gg-btn sm ${ein ? '' : 'pri'}" data-in="${ein ? 'fertig' : 'ein'}">${ein ? 'Fertig eingerichtet' : 'Einrichten'}</button></div>`
        );
      },
      klick(t, s) {
        const b = t.closest('button');
        if (!b) return;
        if (b.dataset.satz) satz(s.id, b.dataset.satz);
        else if (b.dataset.ri)
          GGINNENRAUM.klick(b.dataset, s.id, satz); // natur-innen
        else if (b.dataset.in === 'ein') start(s.id);
        else if (b.dataset.in === 'fertig') stop();
        neu();
      },
    });
    // ---- the section of a chosen thing ----
    G.eigenschaften.teil({
      id: 'moebel',
      order: 10,
      fuer: s => s.art === 'moebel',
      html() {
        const m = selM(),
          I = m && innen(m.id),
          e = I && I.liste[m.i],
          d = e && GBINNEN.ding(e.d),
          it = m && item(m.id);
        if (!d) return '';
        const T = GBKAT.typ(it.typ),
          N = GBINNEN.pruefeR(I.raum, I.liste).filter(n => n.i === m.i),
          aehnlich = GBINNEN.passend(it.typ, d.kat).filter(
            q => q.id !== d.id && !!q.wand === !!d.wand && !!q.decke === !!d.decke
          ),
          sq = (a, icon, title) =>
            `<button type="button" class="gg-sq sm" data-m="${a}" title="${esc(title)}" aria-label="${esc(title)}">${ic(icon, 14)}</button>`;
        return (
          `<header class="gg-eh"><div><b>${esc(d.name)}</b><small>${esc((T ? T.name : '') + ' · ' + wo(I, e))}</small></div><button type="button" class="gg-sq sm" data-m="zu" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben">${ic('x', 13)}</button></header>` +
          `<p class="gb-facts">${de(d.mass[0])} × ${de(d.mass[2])} m · ${de(d.mass[1])} m hoch${d.preis ? ' · rund ' + eur(d.preis) : ''}</p>` +
          (d.text ? `<p class="gb-hint">${esc(d.text)}</p>` : '') +
          `<div class="gg-akt">${sq('l', 'rotl', 'Nach links drehen (Umschalt+R)')}${sq('r', 'rotr', 'Nach rechts drehen (R)')}` +
          `<button type="button" class="gg-btn sm" data-m="wand">An die Wand</button><button type="button" class="gg-btn sm" data-m="del">${ic('trash', 14)}Entfernen</button></div>` +
          // v26-menue: other variants of the same kind with their pictures; only a thing that has none offers its neighbours on the shelf
          ((window.GGTAUSCH && window.GGTAUSCH.innen(d, it.typ)) ||
            (aehnlich.length
              ? `<h5 class="gg-mono">Tauschen gegen</h5><div class="gg-row">${aehnlich
                  .slice(0, 8)
                  .map(
                    q =>
                      `<button type="button" class="gg-chip sm" data-tausch="${esc(q.id)}" title="${esc(q.text || '')}">${esc(q.name)}</button>`
                  )
                  .join('')}</div>`
              : '')) +
          (N.length ? '<ul class="gb-warns">' + N.map(notiz).join('') + '</ul>' : '') +
          (window.GGFINGER && window.GGFINGER.an()
            ? '<p class="gb-hint">Ziehen verschiebt</p>'
            : `<p class="gb-hint">Ziehen verschiebt · Pfeiltasten 10 cm · <span class="gg-key">R</span> dreht · <span class="gg-key">Entf</span> entfernt</p>`)
        );
      },
      klick(t) {
        const m = selM(),
          b = t.closest('button');
        if (!m || !b || (window.GGTAUSCH && window.GGTAUSCH.auf(t))) return; // (v26-menue: „8 Arten“ only shows the rest of them)
        const a = b.dataset.m;
        if (a === 'zu') GG.waehle('bau', m.id);
        else if (a === 'l') dreh(m.id, m.i, -15);
        else if (a === 'r') dreh(m.id, m.i, 15);
        else if (a === 'wand') anWand(m.id, m.i);
        else if (a === 'del') entferne(m.id, m.i);
        else if (b.dataset.tausch) tausche(m.id, m.i, b.dataset.tausch);
        neu();
      },
    });
    // ---- the shelf „Einrichtung“ ----
    G.bibliothek.regal({
      id: 'einrichtung',
      name: 'Einrichtung',
      order: 35,
      art: 'moebel',
      kopf() {
        const id = bauJetzt(),
          it = id && item(id),
          T = it && GBKAT.typ(it.typ);
        // garten-klar: the kinds (Sitzen, Tische, Licht …) are the shelf's groups, which fold – the row of chips above the cards said
        // the same a second time and left room for two cards
        return T
          ? `<p class="gg-leise"><b>${ST.id === id ? 'Einrichten' : 'Passt in'}:</b> ${esc(T.name)}</p>`
          : '<p class="gg-leise">Einen Bau wählen, dann „Einrichten“.</p>'; // (natur-ordnung: one line)
      },
      klick(t) {
        const b = t.closest('[data-ikat]');
        if (!b) return;
        ST.kat = b.dataset.ikat;
      },
      eintraege() {
        const id = bauJetzt(),
          it = id && item(id),
          name = Object.fromEntries(GGDINGE.kat);
        // (kind by kind, in the order of the kinds: a group stands in one piece)
        const reihe = new Map(GGDINGE.kat.map(([k], i) => [k, i])),
          pos = d => (reihe.has(d.kat) ? reihe.get(d.kat) : 99);
        // natur-ordnung: the shelf „Dinge“ asks for what stands outside, or – in the search – for everything
        const ort = GG.bibliothek.ort;
        return GBINNEN.passend(
          ort === 'draussen' ? ort : ort === 'alle' ? null : it ? it.typ : null,
          ort ? null : ST.kat || null
        )
          .map((d, i) => [d, i])
          .sort((a, b) => pos(a[0]) - pos(b[0]) || a[1] - b[1])
          .map(([d]) => ({
            id: d.id,
            art: 'moebel',
            name: d.name,
            bild: bild(d),
            zeile: GGDINGE.zeile(d),
            text: d.text,
            gruppe: ST.kat ? '' : name[d.kat] || '',
            such: (name[d.kat] || '') + ' Möbel Einrichtung ' + (d.such || ''), // natur-aussen, natur-innen: such
          }));
      },
    });
    // ---- keys while a thing is chosen ----
    const wennM = () => !!selM();
    G.taste('delete', () => (selM() ? (entferne(selM().id, selM().i), true) : false), { wenn: wennM });
    G.taste('backspace', () => (selM() ? (entferne(selM().id, selM().i), true) : false), { wenn: wennM });
    G.taste('r', e => (selM() ? (dreh(selM().id, selM().i, e && e.shiftKey ? -15 : 15), true) : false), {
      wenn: wennM,
    });
    // the arrows move it 10 cm along the axis of the building closest to the screen's direction
    const pfeil = (sx, sy) => () => {
      const m = selM(),
        L = m && LIVE(m.id);
      if (!m || !L || sicht() === 'fuss') return false;
      const a = ((P.mode === 'top' ? topAz() : P.az + 180) * Math.PI) / 180, // (lage: topAz – what is up in the plan)
        // the screen's right and up on the ground (site), then in the building's frame
        rx = Math.cos(a),
        ry = -Math.sin(a),
        ux = Math.sin(a),
        uy = Math.cos(a),
        wx = sx * rx + sy * ux,
        wy = sx * ry + sy * uy,
        lx = wx * L.r.c + wy * L.r.s,
        ly = -wx * L.r.s + wy * L.r.c;
      const ax = Math.abs(lx) >= Math.abs(ly);
      schiebe(m.id, m.i, ax ? Math.sign(lx) * 0.1 : 0, ax ? 0 : Math.sign(ly) * 0.1);
      return true;
    };
    G.taste('arrowleft', pfeil(-1, 0), { wenn: wennM });
    G.taste('arrowright', pfeil(1, 0), { wenn: wennM });
    G.taste('arrowup', pfeil(0, 1), { wenn: wennM });
    G.taste('arrowdown', pfeil(0, -1), { wenn: wennM });
  });
  // the selection of another building or none ends furnishing (the thing chosen inside keeps it)
  KERN.on('gg:auswahl', d => {
    if (!ST.id || !d) return;
    if (d.art === 'bau' && d.id === ST.id) return;
    if (d.art === 'moebel' && String(d.id).split(':')[0] === String(ST.id)) return;
    stop();
  });
  return {
    S,
    ST,
    start,
    stop,
    setze,
    freiO, // v26-menue
    setzeFrei, // natur-aussen: a thing on free ground or – with wand of GGWAND.unter – on the wall of a house
    waehle,
    dreh,
    schiebe,
    anWand,
    entferne,
    tausche,
    satz,
    ohneDach,
    // for tests: where a pointer at (clientX, clientY) meets a building's floor / a thing
    boden: (cx, cy, id) => {
      const B = boden(strahl({ clientX: cx, clientY: cy }), id || 0);
      return B ? { id: B.id, x: +B.lx.toFixed(3), y: +B.ly.toFixed(3) } : null;
    },
    ding: (cx, cy) => {
      const h = dingUnter(strahl({ clientX: cx, clientY: cy }));
      return h ? { id: h.id, i: h.i } : null;
    },
    geist: () => (ST.geist && ST.geist.p ? Object.assign({}, ST.geist.p, { da: !!ST.geist.g }) : null),
    // V20q: gg/gg_griff.js asks before it takes a planned thing in the Vogelblick – furnishing keeps the pointer when one of its things is
    // armed, or while a building is furnished (roof off) and the pointer is on one of its things or on its floor
    faengt(e) {
      if (!an() || sicht() !== 'vogel' || P.mode !== 'orbit') return false;
      if (armM()) return true;
      if (!ST.id || !LIVE(ST.id)) return false;
      const rc = strahl(e);
      return !!dingUnter(rc) || !!boden(rc, ST.id);
    },
    get id() {
      return ST.id;
    },
  };
})();
window.GGEINR = GGEINR;
