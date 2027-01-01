// ===================== feat/garten-innen: fire, stoves, steam and water in the planned buildings (GGFEUER) =====================
// What gg/gg_nutzen.js needs when something burns or runs: the sauna's stove, the tub's stove, a small wood stove (GGDINGE 'holzofen'),
// the fire place, a fire bowl; the Aufguss; the outdoor shower. Per source a state – wood laid, burning, how long still, the sauna's
// heat and moisture – and what shows and sounds while it burns: light (the garden buildings' one shared light, garden/garten_in.js,
// registered like a lamp and flickering), the glow of the embers (the building's own 'glut' mesh is shown only then; things through
// GGDINGE.licht), flames and sparks at an open fire (lathe drops and small balls with one glowing material of the common kind), smoke from
// the flue and steam over the stones (many small clouds facing the camera, one field each: gg_feuer_rauch.js), and sounds made in the Web Audio graph
// (crackle, hiss, water – no recordings).
// Nothing exists before the first fire; flames, puffs and their materials are made on first use and live in a small pool.
import * as THREE from 'three';
import { cam, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { audio } from '../audio/audio.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { sun } from '../garden/env.js';
import { warmUp } from '../render/render.js';
import { GARTEN } from '../garden/garten_in.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGDINGE } from './gg_dinge.js';
import { GGINNEN } from './gg_innen.js';
import { GGSCHEIN } from './gg_dinge_schein.js'; // natur-aussen
import { GGABEND } from './gg_dinge_abend.js'; // natur-aussen
import { GGINNENRAUM } from './gg_innen_raum.js'; // natur-innen
import { GGRAUCH } from './gg_feuer_rauch.js'; // natur-verweilen
export const GGFEUER = (() => {
  const S = { feuer: 0, aufguss: 0, puffs: 0, flammen: 0 };
  // per source key: { key, id (building), art: 'ofen' | 'feuer', x, y, z (the fire, building frame above its floor), flue: [x, y, z] | null,
  //   sauna, zuber, i (index of a thing, or −1), holz: 0 | 1, brennt, rest (s of burning left), t (°C, sauna), rh (%), rec (light) }
  const Q = new Map();
  const BRENN = 600; // seconds a fire burns on one load of wood (sped up: a real one burns about an hour)
  const L = id => GB3D.LIVE.get(id) || null,
    // natur-waerme: a stove of the supply is a thing of its own (vs/vs_waerme_bau.js: B.extra.feuer) – its place counts from the ground
    raum = l => (l.B.innen && l.B.innen.raum) || { zf: 0, hw: 3, hd: 3 };
  const welt = (q, x, y, z) => {
    const l = L(q.id);
    if (!l) return null;
    const p = GB3D.toSite(l.r, x, y);
    return [p[0], p[1], l.gz + raum(l).zf + z];
  };
  function quelle(key, o) {
    let q = Q.get(key);
    if (!q) {
      q = { key, holz: 0, brennt: false, rest: 0, t: 18, rh: 12, rec: null, flammen: null, dampf: 0 };
      Q.set(key, q);
    }
    Object.assign(q, o);
    // cold: no glow (the building may just have been built anew)
    glut(q);
    return q;
  }
  function weg(key) {
    const q = Q.get(key);
    if (!q) return;
    licht(q, false);
    flammen(q, false);
    Q.delete(key);
  }
  // ---------------- light and glow ----------------
  // natur-aussen: a fire in the open lights up what is near it by itself (gg_dinge_abend.js), not through the lamp the rooms share
  const draussen = q => {
    const l = L(q.id);
    const R = l && l.B.innen && l.B.innen.raum; // (natur-geniessen: a barbecue has no room at all)
    return !!l && (l.it.typ === 'ding' || (q.art === 'feuer' && !(R && R.tuer)));
  };
  function licht(q, an) {
    if (an && !q.rec) {
      const l = L(q.id);
      if (!l || draussen(q)) return;
      q.rec = {
        key: 'gginnen-feuer:' + q.key,
        b: { c: [l.it.x, l.it.y], az: l.it.az },
        lx: q.x,
        ly: q.y,
        z: l.gz + raum(l).zf + q.z + 0.15,
        mat: null,
        glow: 0,
        dist: q.art === 'feuer' ? 7 : 3.4,
        inten: q.art === 'feuer' ? 4 : 2.2,
        aussen: q.art === 'ofen' ? 0.28 : 0.68, // natur-waerme: behind its door and the wall of the house
        color: 0xff8a3a,
        sw: null,
        label: 'Feuer',
        room: (x, y) => {
          const ll = L(q.id);
          if (!ll) return false;
          if (ll.it.typ === 'ding') return Math.hypot(x - ll.it.x, y - ll.it.y) < 8; // natur-aussen: all who sit round it
          if (q.drin) return q.drin(x, y); // natur-waerme: a stove of the supply is in the building it stands in
          const r = ll.r,
            dx = x - r.cx,
            dy = y - r.cy,
            lx = dx * r.c + dy * r.s,
            ly = -dx * r.s + dy * r.c,
            R = raum(ll);
          return Math.abs(lx) <= R.hw + 0.3 && Math.abs(ly) <= R.hd + 0.3;
        },
        r: 1,
      };
      GLAMPS.push(q.rec);
    }
    if (!q.rec) return;
    try {
      GARTEN.set(q.rec.key, an, true);
    } catch (e) {}
    if (!an) {
      const j = GLAMPS.indexOf(q.rec);
      if (j >= 0) GLAMPS.splice(j, 1);
      q.rec = null;
    }
  }
  // the embers: the building's own glowing mesh (sauna stove's window, the fire place's bed, the tub stove's door) only while it burns;
  // a thing (stove, fire bowl) through GGDINGE.licht
  function glut(q) {
    const l = L(q.id);
    if (!l) return;
    if (q.i >= 0) {
      const t = GGINNEN.dinge(q.id).find(x => x.i === q.i);
      if (t && t.g && !!t.g.userData.an !== q.brennt) GGDINGE.licht(t.g, q.brennt);
      return;
    }
    const m = GB3D.mat('glut', l.B.o);
    for (const c of l.group.children)
      if (c.isMesh && c.material === m && c.visible !== q.brennt) {
        c.visible = q.brennt;
        markDirty();
      }
  }
  // ---------------- flames and sparks at an open fire ----------------
  // natur-aussen: tongues of fire, their glow, sparks and the light on what sits round it (gg_dinge_schein.js, gg_dinge_abend.js) – for a fire built in (a
  // thing brings its own flames); a tub's stove burns lower
  function flammen(q, an) {
    const k = 'feuer:' + q.key;
    if (!an) {
      if (q.flammen) GGSCHEIN.frei(k, null);
      q.flammen = 0;
      return;
    }
    const l = L(q.id),
      w = l && welt(q, q.x, q.y, q.z);
    if (!w) return;
    // (gross: a small one – the barbecue, the flame of a cooker: gg/gg_geniessen_tun.js)
    const g = q.gross || (q.zuber ? 0.45 : 1),
      klein = q.zuber || g < 0.6,
      z = w[2] - 0.17 * g,
      Pk = [],
      sd = (q.x * 3.1 + q.y * 1.7 + 7) % 1;
    // natur-geniessen: a gas cooker – a ring of small blue tongues, hardly any light
    if (q.gas) {
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        Pk.push({
          a: 'hof',
          p: [w[0] + Math.cos(a) * 0.05, w[1] + Math.sin(a) * 0.05, w[2]],
          w: 0.03,
          h: 0.042,
          k: 1.5,
          c: 0x4a80ff,
          fl: 0.25,
          s: (sd + i * 0.618) % 1,
        });
      }
      Pk.push({ a: 'hof', p: [w[0], w[1], w[2]], w: 0.26, h: 0.2, k: 0.3, c: 0x3a66ff, fl: 0.12, s: sd });
      GGSCHEIN.frei(k, Pk, [{ p: [w[0], w[1], w[2] + 0.04], cd: 0.25, w: 1.1, gr: 0.06, fl: 0.2, c: 0x7aa2ff, s: sd }]);
      q.flammen = Pk.length;
      return;
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + sd * 6,
        r = i ? 0.13 * g : 0,
        s = [1, 0.74, 0.8, 0.62, 0.5][i] * g;
      Pk.push({
        a: 'feuer',
        p: [w[0] + Math.cos(a) * r, w[1] + Math.sin(a) * r, z],
        w: 0.95 * s,
        h: 1.05 * s,
        k: 1,
        fl: 0.16,
        s: (sd + i * 0.618) % 1,
      });
    }
    Pk.push({
      a: 'hof',
      p: [w[0], w[1], z + 0.4 * g],
      w: 2.1 * g,
      h: 2.1 * g,
      k: 0.42,
      c: 0xff7a30,
      fl: 0.3,
      b: 0.4 * g,
      s: sd,
    });
    if (!klein) {
      Pk.push({ a: 'rauch', p: [w[0], w[1], z + 0.6], w: 1.5, h: 3.7, k: 1, fl: 0, s: sd });
      for (let i = 0; i < 16; i++)
        Pk.push({
          a: 'funke',
          p: [w[0] + Math.cos(i * 2.4) * 0.14, w[1] + Math.sin(i * 2.4) * 0.14, z + 0.25],
          w: 0.013,
          h: 0.013,
          s: i + sd,
        });
    }
    GGSCHEIN.frei(k, Pk, [
      {
        p: [w[0], w[1], z + 0.45 * g],
        cd: q.zuber ? 7 : klein ? 4 * g : 34,
        w: klein ? 4.5 : 10,
        gr: q.zuber || !klein ? 0.5 * g : 0.3,
        fl: 0.55,
        c: 0xff9f4a,
        s: sd,
      },
    ]);
    q.flammen = Pk.length;
    S.flammen++;
  }
  // ---------------- smoke and steam: many small pale clouds, drawn in one go ----------------
  // natur-verweilen (23.12.2026): a plume instead of single patches. What a wisp looks like and how it moves: gg_feuer_rauch.js (GGRAUCH); here they are two
  // fields of little sheets that face the camera (smoke, steam), one draw call each, unlit, their colour following the daylight so that they do not glow at
  // night. A field is in the scene only while something of it is in the air.
  const MENGE = 224; // wisps in one field at most
  const FELDER = [null, null];
  let RMAT = null;
  function feld(k) {
    if (FELDER[k]) return FELDER[k];
    if (!RMAT) {
      const n = 128,
        A = GGRAUCH.bild(n),
        cv = document.createElement('canvas');
      cv.width = cv.height = n;
      const c = cv.getContext('2d'),
        img = c.createImageData(n, n);
      img.data.fill(255);
      for (let i = 0; i < A.length; i++) img.data[i * 4 + 3] = A[i];
      c.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.flipY = false;
      RMAT = new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false });
    }
    const g = new THREE.BufferGeometry(),
      a = (n, w) => {
        const q = new THREE.BufferAttribute(new Float32Array(MENGE * 4 * n), n, false);
        q.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute(w, q);
        return q.array;
      },
      F = { L: [], pos: a(3, 'position'), uv: a(2, 'uv'), col: a(4, 'color'), g, m: null },
      idx = new Uint16Array(MENGE * 6);
    for (let i = 0; i < MENGE; i++)
      idx.set(
        [0, 1, 2, 0, 2, 3].map(q => i * 4 + q),
        i * 6
      );
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.setDrawRange(0, 0);
    F.m = new THREE.Mesh(g, RMAT);
    Object.assign(F.m, {
      name: 'gginnen-puff',
      frustumCulled: false,
      renderOrder: 4,
      castShadow: false,
      receiveShadow: false,
    });
    F.m.userData.noMerge = true;
    F.m.raycast = () => {}; // (nobody clicks on smoke)
    warmUp(F.m);
    return (FELDER[k] = F);
  }
  // art: 0 over an open fire, 1 from a flue, 2 steam (GGRAUCH.ART); the place in the building's frame above its floor
  function puff(id, x, y, z, art) {
    const l = L(id);
    if (!l || !l.group.parent) return;
    const F = feld(art === 2 ? 1 : 0);
    if (F.L.length >= MENGE) return;
    const w = GB3D.toSite(l.r, x, y);
    F.L.push(GGRAUCH.neu(art, w[0], w[1], l.gz + raum(l).zf + z));
    if (!F.m.parent) l.group.parent.add(F.m);
    S.puffs++;
  }
  const _r = new THREE.Vector3(),
    _o = new THREE.Vector3(),
    SICHT = [];
  function puffsTick(dt) {
    let any = false;
    for (const F of FELDER) {
      if (!F || !F.L.length) continue;
      any = true;
      let n = 0;
      for (const p of F.L) if (GGRAUCH.schritt(p, dt, tt)) F.L[n++] = p;
      F.L.length = n;
      F.g.setDrawRange(0, n * 6);
      if (!n) {
        if (F.m.parent) F.m.parent.remove(F.m);
        continue;
      }
      // facing the camera, each turned its own way; the light of the day on it: pale by day, dim at dusk, nearly unseen at night
      _r.set(1, 0, 0).applyQuaternion(cam.quaternion);
      _o.set(0, 1, 0).applyQuaternion(cam.quaternion);
      const hell = THREE.MathUtils.clamp(0.09 + (sun.visible ? sun.intensity : 0) * 0.28, 0.09, 1);
      for (let i = 0; i < n; i++) {
        const p = F.L[i],
          [r, g, b, a, w] = GGRAUCH.sicht(p, hell, SICHT),
          c = (Math.cos(p.dreh) * w) / 2,
          s = (Math.sin(p.dreh) * w) / 2,
          u = (p.bild % 2) / 2,
          v = p.bild > 1 ? 0.5 : 0;
        for (let k = 0; k < 4; k++) {
          const X = k === 1 || k === 2 ? 1 : -1,
            Y = k > 1 ? 1 : -1,
            q = X * c - Y * s,
            t = X * s + Y * c,
            e = i * 4 + k;
          F.pos[e * 3] = p.x + _r.x * q + _o.x * t;
          F.pos[e * 3 + 1] = p.z + _r.y * q + _o.y * t;
          F.pos[e * 3 + 2] = -p.y + _r.z * q + _o.z * t;
          F.uv[e * 2] = u + (X > 0 ? 0.498 : 0.002);
          F.uv[e * 2 + 1] = v + (Y > 0 ? 0.498 : 0.002);
          F.col[e * 4] = r;
          F.col[e * 4 + 1] = g;
          F.col[e * 4 + 2] = b;
          F.col[e * 4 + 3] = a;
        }
      }
      for (const k of ['position', 'uv', 'color']) F.g.attributes[k].needsUpdate = true;
    }
    return any;
  }
  // ---------------- sounds (Web Audio, by distance and side) ----------------
  let NB = null;
  function noise(ctx) {
    if (!NB) {
      NB = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const a = NB.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    return NB;
  }
  function klang(kind, at, dauer = 1) {
    const A = audio.raw && audio.raw();
    if (!A || A.ctx.state !== 'running' || !at) return;
    const ctx = A.ctx,
      sp = audio.spatial ? audio.spatial(at[0], at[1], 5) : { vol: 1, pan: 0 };
    if (sp.vol < 0.02) return;
    const t = ctx.currentTime + 0.01,
      pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = Math.max(-1, Math.min(1, sp.pan));
      pan.connect(A.sfx);
    }
    const out = pan || A.sfx;
    const burst = (t0, f, q, v, len, typ = 'bandpass') => {
      const s = ctx.createBufferSource(),
        fl = ctx.createBiquadFilter(),
        g = ctx.createGain();
      s.buffer = noise(ctx);
      fl.type = typ;
      fl.frequency.value = f;
      fl.Q.value = q;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * sp.vol), t0 + Math.min(0.05, len / 4));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      s.connect(fl);
      fl.connect(g);
      g.connect(out);
      s.start(t0, Math.random() * 0.5, len + 0.05);
    };
    if (kind === 'knistern')
      for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++)
        burst(
          t + k * (0.04 + Math.random() * 0.1),
          900 + Math.random() * 2600,
          1.2,
          0.06 + Math.random() * 0.06,
          0.05 + Math.random() * 0.05
        );
    else if (kind === 'zischen') burst(t, 4200, 0.6, 0.22, 1.6, 'highpass');
    else if (kind === 'wasser') burst(t, 1800, 0.4, 0.1, dauer, 'bandpass');
  }
  // ---------------- what one does ----------------
  // lay wood (from the wood crate, the wood store or the shed – said in the text), light it, put more on
  function einlegen(key) {
    const q = Q.get(key);
    if (!q || q.holz) return false;
    q.holz = 1;
    KERN.emit('gginnen:feuer', { key, was: 'holz' });
    return true;
  }
  function anzuenden(key) {
    const q = Q.get(key);
    if (!q || !q.holz) return false;
    q.holz = 0;
    q.brennt = true;
    q.rest = q.strom ? 36 * BRENN : BRENN; // (planer: one that runs on current stays on until somebody switches it off, its control after six hours)
    S.feuer++;
    if (!q.strom) licht(q, true);
    if (q.art === 'feuer' && q.i < 0) flammen(q, true);
    glut(q);
    KERN.emit('gginnen:feuer', { key, was: 'an' });
    markDirty(true);
    return true;
  }
  function nachlegen(key) {
    const q = Q.get(key);
    if (!q || !q.brennt) return false;
    q.rest = Math.min(BRENN * 1.5, q.rest + BRENN * 0.6);
    KERN.emit('gginnen:feuer', { key, was: 'nach' });
    return true;
  }
  function aus(q) {
    q.brennt = false;
    q.rest = 0;
    licht(q, false);
    flammen(q, false);
    glut(q);
    KERN.emit('gginnen:feuer', { key: q.key, was: 'aus' });
    markDirty(true);
  }
  // the Aufguss: a ladle of water on the stones – steam, a hiss, the moisture jumps, the heat is felt more
  function aufguss(key) {
    const q = Q.get(key);
    if (!q || !q.sauna) return false;
    q.rh = Math.min(45, q.rh + 9);
    q.dampf = 2.2;
    S.aufguss++;
    klang('zischen', welt(q, q.x, q.y, q.z + 0.9));
    for (let k = 0; k < 16; k++)
      puff(q.id, q.x + (Math.random() - 0.5) * 0.25, q.y + 0.55 + (Math.random() - 0.5) * 0.2, q.z + 0.95, 2);
    KERN.emit('gginnen:feuer', { key, was: 'aufguss' });
    markDirty();
    return true;
  }
  // ---------------- the shower: water from the rose while it runs ----------------
  let WMAT = null,
    WGEO = null;
  const WASSER = new Map();
  function dusche(id, brause, an) {
    const l = L(id),
      k = id + ':' + brause.join(',');
    let w = WASSER.get(k);
    if (!an) {
      if (w && w.m.parent) w.m.parent.remove(w.m);
      WASSER.delete(k);
      markDirty();
      return false;
    }
    if (!l) return false;
    if (!WMAT) {
      WMAT = plain({ color: 0xcfe6f2, transparent: true, opacity: 0.28, depthWrite: false, roughness: 0.1 });
      WGEO = new THREE.CylinderGeometry(0.06, 0.2, 1, 14, 1, true);
    }
    if (!w) {
      const m = new THREE.Mesh(WGEO, WMAT),
        R = raum(l),
        hgt = brause[2] - 0.05;
      m.scale.set(1, hgt, 1);
      m.position.set(brause[0], R.zf + 0.05 + hgt / 2, -brause[1]);
      m.renderOrder = 4;
      m.castShadow = false;
      m.name = 'gginnen-wasser';
      l.group.add(m);
      w = { m, t: 0, at: brause };
      WASSER.set(k, w);
    }
    w.t = 0;
    markDirty();
    return true;
  }
  const ABENDFEUER = new Set(['feuerkorb', 'schwedenfeuer', 'feuerschale', 'lagerfeuer', 'kesselfeuer']); // natur-aussen
  const abendfeuer = q => {
    const l = L(q.id);
    if (!l || q.art !== 'feuer') return false;
    if (l.it.typ === 'feuerstelle') return true;
    const e = l.it.typ === 'ding' && q.i >= 0 && l.B.innen.liste[q.i];
    return !!e && ABENDFEUER.has(e.d);
  };
  // ---------------- per frame ----------------
  let acc = 0,
    tt = 0;
  KERN.tick(dt => {
    if (!Q.size && !FELDER.some(F => F && F.L.length) && !WASSER.size) return;
    tt += dt;
    acc += dt;
    let dirty = puffsTick(dt);
    const o = KERN.where ? KERN.where() : null;
    for (const q of Q.values()) {
      if (!L(q.id)) {
        weg(q.key); // natur-innen: with its light – the lamp stayed on where the building had stood
        continue;
      }
      // the sauna's heat follows its fire: up to about 85 °C in 45 minutes (here quicker), down again when it is out; moisture fades
      if (q.sauna) {
        const ziel = q.brennt ? 85 : 18,
          k = q.brennt ? 0.012 : 0.004;
        q.t += (ziel - q.t) * Math.min(1, k * dt * 10);
        q.rh += (12 - q.rh) * Math.min(1, 0.02 * dt);
      }
      // natur-aussen: in the evening the fires one sits at burn with the lights of the garden (the switch in the menu, GGABEND) – and go out with them
      if (abendfeuer(q)) {
        if (GGABEND.an && !q.brennt && q.abend !== GGABEND.S.nr) {
          q.abend = GGABEND.S.nr;
          q.selbst = true;
          q.holz = 1;
          anzuenden(q.key);
        } else if (!GGABEND.an && q.selbst) {
          q.selbst = false;
          if (q.brennt) aus(q);
        }
        if (q.selbst) q.rest = Math.max(q.rest, 30);
      }
      // natur-innen: so does the stove of a room whose evenings are meant to be cosy (o.il, gg/gg_innen_raum.js) – lit once an evening, one may let it go out
      if (q.art === 'ofen' && q.i >= 0 && !q.sauna && !q.zuber) {
        const w = GGINNENRAUM.ofen(L(q.id));
        if (w && !q.zimmer) {
          q.zimmer = true;
          if (!q.brennt) {
            q.holz = 1;
            anzuenden(q.key);
          }
          q.selbst = true;
        } else if (!w && q.zimmer) {
          q.zimmer = false;
          if (q.selbst && q.brennt) aus(q);
          q.selbst = false;
        }
        if (q.selbst && q.brennt) q.rest = Math.max(q.rest, 30);
      }
      if (!q.brennt) continue;
      q.rest -= dt;
      if (q.rest <= 0) {
        aus(q);
        continue;
      }
      // flicker of the light that is with this fire
      if (q.rec && GARTEN.cur && GARTEN.cur() === q.rec.key)
        GARTEN.light.intensity = q.rec.inten * (0.8 + 0.2 * Math.sin(tt * 13.7) * Math.sin(tt * 7.1 + 1));
      // smoke from its flue (natur-aussen: an open fire's smoke is drawn with its flames, gg_dinge_schein.js)
      if (q.flue) {
        q.rauch = Math.min(
          4,
          (q.rauch || 0) + dt * GGRAUCH.rate(1, Math.hypot(cam.position.x - (q.wx || 0), -cam.position.z - (q.wy || 0)))
        );
        for (; q.rauch >= 1; q.rauch--) puff(q.id, q.flue[0], q.flue[1], q.flue[2] + 0.05, 1);
      }
      if (acc > 0.35) {
        const w = welt(q, q.x, q.y, q.z),
          d = o && w ? Math.hypot(o[0] - w[0], o[1] - w[1]) : 99;
        if (w) [q.wx, q.wy] = w;
        // natur-klang: a fire that goes on, with its cracks (audio/klang.js); without it the short bursts as before
        if (
          !q.gas &&
          !q.strom &&
          d < 14 &&
          !(window.KLANG && window.KLANG.feuer(w, q.art === 'feuer' ? 'lagerfeuer' : 'ofen')) &&
          d < 9
        )
          klang('knistern', w);
        glut(q);
      }
    }
    for (const [k, w] of WASSER) {
      w.t += dt;
      w.m.rotation.y += dt * 3;
      dirty = true;
      if (acc > 0.35) {
        const l = L(+k.split(':')[0]);
        if (l) klang('wasser', GB3D.toSite(l.r, w.at[0], w.at[1]), 0.5);
      }
      if (w.t > 60 || !L(+k.split(':')[0])) dusche(+k.split(':')[0], w.at, false);
    }
    if (acc > 0.35) acc = 0;
    if (dirty) markDirty();
  }, 'gg/gg_feuer');
  return {
    S,
    Q,
    quelle,
    weg,
    einlegen,
    anzuenden,
    nachlegen,
    aufguss,
    dusche,
    klang,
    // natur-geniessen: it goes out
    loesche: key => {
      const q = Q.get(key);
      if (q && q.brennt) aus(q);
    },
    wolken: () => FELDER.map(F => (F ? F.L.length : 0)), // how many wisps are in the air: [smoke, steam]
    zustand: key => {
      const q = Q.get(key);
      return q
        ? { holz: q.holz, brennt: q.brennt, rest: Math.round(q.rest), t: Math.round(q.t), rh: Math.round(q.rh) }
        : null;
    },
    laeuft: id => [...WASSER.keys()].some(k => k.startsWith(id + ':')),
    BRENN,
  };
})();
window.GGFEUER = GGFEUER;
