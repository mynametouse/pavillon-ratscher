// ===================== feat/garten-innen: fire, stoves, steam and water in the planned buildings (GGFEUER) =====================
// What gg/gg_nutzen.js needs when something burns or runs: the sauna's stove, the tub's stove, a small wood stove (GGDINGE 'holzofen'),
// the fire place, a fire bowl; the Aufguss; the outdoor shower. Per source a state – wood laid, burning, how long still, the sauna's
// heat and moisture – and what shows and sounds while it burns: light (the garden buildings' one shared light, garden/garten_in.js,
// registered like a lamp and flickering), the glow of the embers (the building's own 'glut' mesh is shown only then; things through
// GGDINGE.licht), flames and sparks at an open fire (lathe drops and small balls with one glowing material of the common kind), smoke from
// the flue and steam over the stones (soft clouds facing the camera, unlit like the place finder's field, one copy per puff – no new
// shader program), and sounds made in the Web Audio graph (crackle, hiss, water – no recordings).
// Nothing exists before the first fire; flames, puffs and their materials are made on first use and live in a small pool.
import * as THREE from 'three';
import { cam, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { audio } from '../audio/audio.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { sun } from '../garden/env.js';
import { GARTEN } from '../garden/garten_in.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGDINGE } from './gg_dinge.js';
import { GGINNEN } from './gg_innen.js';
import { GGSCHEIN } from './gg_dinge_schein.js'; // natur-aussen
import { GGABEND } from './gg_dinge_abend.js'; // natur-aussen
import { GGINNENRAUM } from './gg_innen_raum.js'; // natur-innen
export const GGFEUER = (() => {
  const S = { feuer: 0, aufguss: 0, puffs: 0, flammen: 0 };
  // per source key: { key, id (building), art: 'ofen' | 'feuer', x, y, z (the fire, building frame above its floor), flue: [x, y, z] | null,
  //   sauna, zuber, i (index of a thing, or −1), holz: 0 | 1, brennt, rest (s of burning left), t (°C, sauna), rh (%), rec (light) }
  const Q = new Map();
  const BRENN = 600; // seconds a fire burns on one load of wood (sped up: a real one burns about an hour)
  const L = id => GB3D.LIVE.get(id) || null;
  const welt = (q, x, y, z) => {
    const l = L(q.id);
    if (!l) return null;
    const p = GB3D.toSite(l.r, x, y);
    return [p[0], p[1], l.gz + l.B.innen.raum.zf + z];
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
    return !!l && (l.it.typ === 'ding' || (q.art === 'feuer' && !(l.B.innen.raum && l.B.innen.raum.tuer)));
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
        z: l.gz + l.B.innen.raum.zf + q.z + 0.15,
        mat: null,
        glow: 0,
        dist: q.art === 'feuer' ? 7 : 3.4,
        inten: q.art === 'feuer' ? 4 : 2.2,
        color: 0xff8a3a,
        sw: null,
        label: 'Feuer',
        room: (x, y) => {
          const ll = L(q.id);
          if (!ll) return false;
          if (ll.it.typ === 'ding') return Math.hypot(x - ll.it.x, y - ll.it.y) < 8; // natur-aussen: all who sit round it
          const r = ll.r,
            dx = x - r.cx,
            dy = y - r.cy,
            lx = dx * r.c + dy * r.s,
            ly = -dx * r.s + dy * r.c,
            R = ll.B.innen.raum;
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
    const g = q.zuber ? 0.45 : 1,
      z = w[2] - 0.17 * g,
      Pk = [],
      sd = (q.x * 3.1 + q.y * 1.7 + 7) % 1;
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
    if (!q.zuber)
      for (let i = 0; i < 16; i++)
        Pk.push({
          a: 'funke',
          p: [w[0] + Math.cos(i * 2.4) * 0.14, w[1] + Math.sin(i * 2.4) * 0.14, z + 0.25],
          w: 0.013,
          h: 0.013,
          s: i + sd,
        });
    GGSCHEIN.frei(k, Pk, [
      {
        p: [w[0], w[1], z + 0.45 * g],
        cd: q.zuber ? 7 : 34,
        w: q.zuber ? 4.5 : 10,
        gr: 0.5 * g,
        fl: 0.55,
        c: 0xff8a38,
        s: sd,
      },
    ]);
    q.flammen = Pk.length;
    S.flammen++;
  }
  // ---------------- smoke and steam: puffs from a small pool ----------------
  // garten-pflanzen (V20s, „nicht spielzeughaft“): a puff is a soft cloud facing the camera – a picture drawn once in the page (a round
  // falloff with a frayed edge, no ball), turning slowly, growing and thinning as it rises; unlit (the field of the place finder has the
  // same kind of material – no new shader program), its colour following the daylight so that it does not glow at night
  const PUFFS = [];
  let PGEO = null,
    PTEX = null;
  function wolke() {
    if (PTEX) return PTEX;
    const n = 128,
      cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const c = cv.getContext('2d'),
      img = c.createImageData(n, n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const dx = ((x + 0.5) / n) * 2 - 1,
          dy = ((y + 0.5) / n) * 2 - 1,
          r = Math.hypot(dx, dy),
          // a frayed edge: two waves of different length round the middle
          w =
            0.5 + 0.25 * Math.sin(Math.atan2(dy, dx) * 5 + r * 3) + 0.25 * Math.sin(dx * 9.1 + Math.sin(dy * 6.7) * 2),
          a = Math.pow(Math.max(0, 1 - r * (0.92 + 0.3 * w)), 1.7),
          i = (y * n + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(255 * Math.min(1, a * 1.3));
      }
    c.putImageData(img, 0, 0);
    PTEX = new THREE.CanvasTexture(cv);
    PTEX.colorSpace = THREE.SRGBColorSpace;
    return PTEX;
  }
  const ROT = new THREE.Quaternion(),
    ZA = new THREE.Vector3(0, 0, 1),
    COL0 = new THREE.Color();
  function puff(id, x, y, z, dampf, feuer) {
    const l = L(id);
    if (!l) return;
    if (!PGEO) PGEO = new THREE.PlaneGeometry(1, 1);
    let p = PUFFS.find(q => !q.an);
    if (!p) {
      if (PUFFS.length >= 40) return;
      const m = new THREE.Mesh(
        PGEO,
        new THREE.MeshBasicMaterial({ map: wolke(), transparent: true, opacity: 0, depthWrite: false })
      );
      m.castShadow = false;
      m.receiveShadow = false;
      m.renderOrder = 4;
      m.name = 'gginnen-puff';
      p = { m, an: false };
      PUFFS.push(p);
    }
    const w = GB3D.toSite(l.r, x, y);
    p.an = true;
    p.t = 0;
    p.life = dampf ? 2.2 : 6;
    p.dampf = dampf;
    p.p = [w[0] + (Math.random() - 0.5) * 0.06, w[1] + (Math.random() - 0.5) * 0.06, l.gz + l.B.innen.raum.zf + z];
    p.v = [(Math.random() - 0.5) * 0.1 + (dampf ? 0 : 0.15), (Math.random() - 0.5) * 0.1, dampf ? 0.55 : 0.45];
    p.dreh = Math.random() * 6.283;
    p.w = (Math.random() - 0.5) * 0.6;
    p.farbe = dampf ? 0xf4f4f2 : 0x9a968f;
    p.glut = !dampf && !!feuer; // natur-aussen: over an open fire
    l.group.parent.add(p.m);
    S.puffs++;
  }
  function puffsTick(dt) {
    let any = false;
    for (const p of PUFFS) {
      if (!p.an) continue;
      any = true;
      p.t += dt;
      const u = p.t / p.life;
      if (u >= 1) {
        p.an = false;
        if (p.m.parent) p.m.parent.remove(p.m);
        continue;
      }
      for (let k = 0; k < 3; k++) p.p[k] += p.v[k] * dt;
      p.m.position.copy(V(p.p[0], p.p[1], p.p[2]));
      // facing the camera, turning slowly about the view; a quad twice the old ball's size (its soft edge is mostly clear)
      p.dreh += p.w * dt;
      p.m.quaternion.copy(cam.quaternion).multiply(ROT.setFromAxisAngle(ZA, p.dreh));
      p.m.scale.setScalar(2.2 * ((p.dampf ? 0.06 : 0.07) + u * (p.dampf ? 0.22 : 0.32)));
      p.m.material.opacity = (p.dampf ? 0.5 : 0.32) * Math.sin(Math.PI * Math.min(1, u * 1.3));
      // the light of the day on it: grey by day, dim at dusk, nearly unseen at night
      const hell = THREE.MathUtils.clamp(0.14 + (sun.visible ? sun.intensity : 0) * 0.26, 0.14, 1);
      p.m.material.color.copy(COL0.setHex(p.farbe).multiplyScalar(hell));
      // natur-aussen: … and red from below while it is just over the flames
      if (p.glut) {
        const g = Math.pow(Math.max(0, 1 - u * 3.4), 2) * (1 - hell) * 0.42;
        p.m.material.color.r += g;
        p.m.material.color.g += g * 0.34;
        p.m.material.color.b += g * 0.08;
      }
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
    q.rest = BRENN;
    S.feuer++;
    licht(q, true);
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
    for (let k = 0; k < 6; k++)
      puff(q.id, q.x + (Math.random() - 0.5) * 0.25, q.y + 0.55 + (Math.random() - 0.5) * 0.2, q.z + 0.95, true);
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
        R = l.B.innen.raum,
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
    if (!Q.size && !PUFFS.some(p => p.an) && !WASSER.size) return;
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
      if (acc > 0.35) {
        const w = welt(q, q.x, q.y, q.z),
          d = o && w ? Math.hypot(o[0] - w[0], o[1] - w[1]) : 99;
        if (d < 9) klang('knistern', w);
        if (q.flue && Math.random() < 0.6) puff(q.id, q.flue[0], q.flue[1], q.flue[2] + 0.05, false);
        else if (q.art === 'feuer' && !q.flue && q.i < 0 && Math.random() < 0.5)
          puff(q.id, q.x, q.y, q.z + 0.7, false, true);
        else if (
          q.art === 'feuer' &&
          !q.flue &&
          q.i >= 0 &&
          L(q.id) &&
          L(q.id).it.typ === 'ding' &&
          Math.random() < 0.3
        )
          puff(q.id, q.x, q.y, q.z + 0.6, false, true); // natur-aussen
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
