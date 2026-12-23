// ===================== natur-stimmung: what a mood leaves lying about – dew, webs, mist wisps, puddles, drips, steam (STIMDINGE) =====================
// Small things of a moment in the garden, only while one is in the garden mode and only when their hour has come (render/stimmung.js):
//   dew       a few thousand grains on the grass round the eye, each flashing when one looks at it from the right side – a still view
//             stands still, a step makes the meadow glitter; most against the sun, gone by about nine
//   webs      sheet webs in the meadow, seen only while the dew is on them
//   wisps     soft banks of mist along the brook, where the cold air gathers
//   puddles   on the trodden ways and on planned gravel after rain, still water that shows the sky
//   drips     from the eaves in the rain and a while after it, only near the walker
//   steam     over a planned tub and the compost on a cold or misty morning
// One new shader program (the grains and the drips share it, warmed up when the mode first opens); everything else is drawn with kinds of
// material the garden has. Nothing is built before the first mood that needs it; nothing moves but drips and steam near the walker.
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cam, scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { NOPATH, sun, sunDir } from '../garden/env.js';
import { STREAM } from '../garden/stream_geo.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GPLAN } from '../gplan/gplan.js';
import { P } from '../game/walkable.js';
import { DN } from '../time/daynight.js';
import { WETTER } from '../wetter/wetter.js';
import { RENDER, warmUp } from './render.js';
import { STIMMUNG } from './stimmung.js';
import { STIMREIN } from './stimmung_rein.js';
export const STIMDINGE = (() => {
  const { sst } = STIMREIN;
  const S = { an: false, warm: false, tropfen: 0, pfuetzen: 0, netze: 0, dampf: 0, acc: 0 };
  let seed = 9173;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const G = new THREE.Group();
  G.name = 'stimmung-dinge';
  G.visible = false;
  G.userData.noMerge = true;
  scene.add(G);
  const still = m => {
    m.castShadow = m.receiveShadow = false;
    m.userData.noMerge = true;
    m.raycast = () => {};
    return m;
  };
  const boden = (x, y) => {
    const z = KERN.ground(x, y);
    return Number.isFinite(z) ? z : 0;
  };
  // ---------------- the one program: points that glint (dew) or fall (drips) ----------------
  const U = () => ({
    uK: { value: 0 },
    uT: { value: 0 },
    uPx: { value: 600 },
    uBox: { value: 24 },
    uZ: { value: 0 },
    // nearer than this no grain: up close render/nah.js lays real drops on the blades (when it is there)
    uN: { value: 0.9 },
    uM: { value: 1 },
    uS: { value: new THREE.Vector3(0, 1, 0) },
    uC: { value: new THREE.Color(1, 1, 1) },
  });
  function punktMat() {
    return new THREE.ShaderMaterial({
      uniforms: U(),
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: `attribute vec4 aS; uniform float uK, uT, uPx, uBox, uZ, uN, uM; uniform vec3 uS; varying float vA, vF;
        void main(){ vec3 p; float px; vF = 1.0; vA = 0.0;
          if (uBox > 0.0) {
            // a grain of dew: its place wraps round the eye; it flashes where its own little mirror meets the eye
            vec2 c = cameraPosition.xz, q = aS.xy * uBox; q = c + mod(q - c + 0.5 * uBox, uBox) - 0.5 * uBox;
            p = vec3(q.x, uZ + 0.05 + 0.2 * aS.z, q.y);
            vec3 v = cameraPosition - p; float d = length(v); v /= d;
            float f = fract(dot(v, vec3(37.0, 23.0, 31.0) * (0.4 + aS.w)) + aS.z * 17.0);
            float g = smoothstep(0.7, 0.97, f), b = 0.45 + 1.1 * pow(max(dot(-v, uS), 0.0), 2.0);
            vA = uK * b * (0.3 + 1.6 * g) * (1.0 - smoothstep(0.32 * uBox, 0.5 * uBox, d)) * smoothstep(0.55 * uN, 1.35 * uN, d);
            px = clamp(uPx * 0.009 / d, 1.5, 5.5) * (0.6 + 0.9 * g);
          } else {
            // a drip from the eaves, seen while it falls: a streak as long as a fortieth of a second of its way (aS: a phase, the height it
            // falls, how often a second, a size; uM: more often while it rains)
            float f = aS.z * uM, u = fract(uT * f + aS.x) / f, len = 0.012 + 0.22 * u; p = position; p.y -= 4.9 * u * u;
            if (u * u * 4.9 > aS.y) p.y = -1e4;
            float d = distance(cameraPosition, p); vA = uK * (1.0 - smoothstep(9.0, 15.0, d)) * 0.7 * smoothstep(0.03, 0.16, u);
            px = clamp(uPx * len / d, 1.5, 40.0); vF = max(1.0, len / (0.007 + 0.004 * aS.w));
          }
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_PointSize = px;
          if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `uniform vec3 uC; varying float vA, vF;
        void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; q.x *= vF; float a = vA * (1.0 - smoothstep(0.15, 1.0, dot(q, q)));
          if (a < 0.004) discard; gl_FragColor = vec4(uC, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  }
  function punkte(pos, s, mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(s), 4));
    const m = still(new THREE.Points(g, mat));
    m.frustumCulled = false;
    m.name = name;
    m.renderOrder = 7;
    m.visible = false;
    G.add(m);
    return m;
  }
  // ---------------- pictures painted once ----------------
  function bild(w, h, male) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    male(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  // a sheet web: a dense, irregular mesh of threads, thinning to its rim, beaded with dew
  const netzBild = () =>
    bild(128, 128, (c, w) => {
      c.lineWidth = 0.7;
      for (let i = 0; i < 90; i++) {
        const a = rnd() * 6.283,
          b = a + 1.2 + rnd() * 3.6,
          r1 = (0.3 + 0.68 * Math.sqrt(rnd())) * 60,
          r2 = (0.3 + 0.68 * Math.sqrt(rnd())) * 60;
        c.strokeStyle = `rgba(255,255,255,${0.12 + 0.2 * rnd()})`;
        c.beginPath();
        c.moveTo(w / 2 + Math.cos(a) * r1, w / 2 + Math.sin(a) * r1);
        c.lineTo(w / 2 + Math.cos(b) * r2, w / 2 + Math.sin(b) * r2);
        c.stroke();
      }
      const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, 60);
      g.addColorStop(0, 'rgba(255,255,255,.1)');
      g.addColorStop(0.55, 'rgba(255,255,255,.07)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      for (let i = 0; i < 240; i++) {
        const a = rnd() * 6.283,
          r = Math.sqrt(rnd()) * 54;
        c.fillStyle = `rgba(255,255,255,${0.3 + 0.6 * rnd()})`;
        c.fillRect(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, 1, 1);
      }
    });
  // a bank of mist: many soft blobs, wide and low, denser at the foot
  const schwadenBild = () =>
    bild(256, 64, (c, w, h) => {
      for (let i = 0; i < 46; i++) {
        const x = w * (0.16 + 0.68 * rnd()),
          y = h * (0.42 + 0.4 * rnd()),
          r = h * (0.16 + 0.3 * rnd()) * (1 - Math.abs(x / w - 0.5)),
          g = c.createRadialGradient(x, y, 0, x, y, r * 1.6);
        g.addColorStop(0, 'rgba(255,255,255,.17)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }
      // nothing at the rim
      c.globalCompositeOperation = 'destination-in';
      const v = c.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(0.5, 'rgba(0,0,0,1)');
      v.addColorStop(0.8, 'rgba(0,0,0,1)');
      v.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = v;
      c.fillRect(0, 0, w, h);
    });
  // four puddles in one picture: noise cut at a water level – bays, a stone that stands out, a shallow rim
  const lachenBild = () => {
    const n = 128,
      Q = Array.from({ length: 1024 }, rnd),
      f = x => x * x * (3 - 2 * x),
      rau = (x, y) => {
        const i = Math.floor(x),
          j = Math.floor(y),
          u = f(x - i),
          v = f(y - j),
          q = (a, b) => Q[(((j + b) & 31) << 5) | ((i + a) & 31)];
        return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v;
      };
    return bild(2 * n, 2 * n, (c, w, h) => {
      const D = c.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const u = ((x % n) + 0.5) / (n / 2) - 1,
            v = ((y % n) + 0.5) / (n / 2) - 1,
            t = 0.6 * rau(x / 29, y / 29) + 0.33 * rau(x / 12, y / 12) + 0.07 * rau(x / 4, y / 4),
            z = 0.62 - Math.hypot(u, v / 0.72) + 1.1 * (t - 0.5),
            a =
              (0.62 * sst(0, 0.05, z) + 0.38 * sst(0.05, 0.3, z)) *
              (1 - sst(0.88, 0.98, Math.max(Math.abs(u), Math.abs(v)))),
            k = 4 * (y * w + x);
          D.data[k] = D.data[k + 1] = D.data[k + 2] = 255;
          D.data[k + 3] = 255 * a;
        }
      c.putImageData(D, 0, 0);
    });
  };
  const wolkeBild = () =>
    bild(64, 64, (c, w) => {
      for (let i = 0; i < 12; i++) {
        const a = rnd() * 6.283,
          r = rnd() * 12,
          x = w / 2 + Math.cos(a) * r,
          y = w / 2 + Math.sin(a) * r,
          g = c.createRadialGradient(x, y, 0, x, y, 19);
        g.addColorStop(0, 'rgba(255,255,255,.2)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, w, w);
      }
    });
  const flach = t => new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false });
  // ---------------- built on first need ----------------
  // what the plan has changed since it was built (each thing is built anew when its weather needs it)
  const ALT = { netze: true, pf: true, traufe: true, dampf: true };
  let TAU = null,
    TROPF = null,
    NETZ = null,
    PF = null,
    SCHW = null,
    DAMPF = null;
  function tau() {
    if (TAU) return TAU;
    const n = 5200,
      s = [];
    for (let i = 0; i < n * 4; i++) s.push(rnd());
    return (TAU = punkte(new Array(n * 3).fill(0), s, punktMat(), 'stimmung-tau'));
  }
  // what is planned and shown (hidden by „Vorher“ it drips, steams and wets nothing)
  const geplant = () =>
    [...GB3D.LIVE.values()].filter(l => l.it && l.group && l.group.visible && l.group.parent?.visible !== false);
  // where a web may lie: open grass, no building, no trodden way, nothing planned
  function frei(x, y, L) {
    const st = GPLAN.site();
    if (!st) return false;
    for (const b of st.buildings || []) if (b.foot && innen(x, y, b.foot, 0.6)) return false;
    for (const l of L) {
      const o = l.it.o || {},
        dx = x - l.r.cx,
        dy = y - l.r.cy;
      if (
        Math.abs(dx * l.r.c + dy * l.r.s) < (o.w || 1) / 2 + 0.3 &&
        Math.abs(-dx * l.r.s + dy * l.r.c) < (o.d || 1) / 2 + 0.3
      )
        return false;
    }
    return !weg(x, y, 0.7);
  }
  function innen(x, y, F, rand) {
    // convex or not: distance to the edges and the crossing number
    let drin = false,
      nah = 1e9;
    for (let i = 0, j = F.length - 1; i < F.length; j = i++) {
      const [ax, ay] = F[j],
        [bx, by] = F[i];
      if (by > y !== ay > y && x < ((ax - bx) * (y - by)) / (ay - by) + bx) drin = !drin;
      nah = Math.min(nah, strecke(x, y, ax, ay, bx, by));
    }
    return drin || nah < rand;
  }
  const strecke = (x, y, ax, ay, bx, by) => {
    const dx = bx - ax,
      dy = by - ay,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  };
  const weg = (x, y, r) =>
    ((GPLAN.site() || {}).paths || []).some(p =>
      p.some((q, i) => i && strecke(x, y, p[i - 1][0], p[i - 1][1], q[0], q[1]) < r)
    );
  function netze() {
    ALT.netze = false;
    const L = [],
      da = geplant();
    seed = 5501;
    for (let i = 0; i < 260 && L.length < 46; i++) {
      const x = -15 + rnd() * 30,
        y = -34 + rnd() * 56;
      if (!frei(x, y, da)) continue;
      const g = new THREE.PlaneGeometry(1, 1),
        d = 0.14 + 0.16 * rnd();
      g.rotateX(-Math.PI / 2);
      g.scale(d * 2, 1, d * 1.6);
      g.rotateX((rnd() - 0.5) * 0.3);
      g.rotateZ((rnd() - 0.5) * 0.3);
      g.rotateY(rnd() * 6.28);
      const p = V(x, y, boden(x, y) + 0.1 + 0.08 * rnd());
      g.translate(p.x, p.y, p.z);
      L.push(g);
    }
    const m = NETZ && NETZ.material;
    if (NETZ) {
      G.remove(NETZ);
      NETZ.geometry.dispose();
      NETZ = null;
    }
    S.netze = L.length;
    if (!L.length) return null;
    NETZ = still(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(L), m || flach(netzBild())));
    NETZ.name = 'stimmung-netze';
    NETZ.renderOrder = 5;
    G.add(NETZ);
    return NETZ;
  }
  function schwaden() {
    if (SCHW) return SCHW;
    const t = schwadenBild(),
      g = new THREE.PlaneGeometry(1, 1),
      T0 = STREAM.TB;
    SCHW = { g: new THREE.Group(), m: flach(t), L: [], k: 0 };
    SCHW.g.name = 'stimmung-schwaden';
    for (let i = 0; i < 9; i++) {
      const q = STREAM.wpt(T0 - 34 + i * 7.5 + 3 * rnd(), STREAM.cOff(T0 - 34 + i * 7.5)),
        w = 7 + 5 * rnd(),
        h = 1.1 + 0.8 * rnd(),
        m = still(new THREE.Mesh(g, SCHW.m.clone())); // (v26-blick: one each – a bank thins out as one comes near)
      m.position.copy(V(q[0], q[1], boden(q[0], q[1]) + h * 0.36));
      m.scale.set(w, h, 1);
      m.renderOrder = 6;
      SCHW.g.add(m);
      SCHW.L.push(m);
    }
    G.add(SCHW.g);
    return SCHW;
  }
  // puddles: one of the four pictures, turned along the way, its water level a hair above it
  function pfuetzen() {
    ALT.pf = false;
    seed = 7717;
    const L = [],
      lachen = [],
      lache = (x, y, z, r, az, plan = 0) => {
        lachen.push({ x, y, z, r, plan });
        const g = new THREE.PlaneGeometry(1, 1),
          uv = g.attributes.uv,
          i = Math.floor(rnd() * 4);
        for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) + (i & 1)) / 2, (uv.getY(k) + (i >> 1)) / 2);
        // (the water fills about two thirds of its picture: as wide as r says)
        g.scale(r * 3, r * 3, 1);
        g.rotateX(-Math.PI / 2);
        g.rotateY(az + (rnd() - 0.5) * 0.6);
        const p = V(x, y, z);
        g.translate(p.x, p.y, p.z);
        L.push(g);
      };
    const st = GPLAN.site() || {},
      haus = (x, y) => (st.buildings || []).some(b => b.foot && innen(x, y, b.foot, 0.5));
    // today (phase 0) the garden has no gravel ways: the ones people have trodden in the lawn are worked out from the gate to the doors by
    // garden/boden_echt.js (natur-boden; with a net of ways in the draft they have grown over). Water stands where its map says the earth is
    // bare, along the track
    const E = NOPATH.value ? window.BODENECHT : null,
      R = E && st.boundary && st.boundary.length > 2 ? st.boundary : null;
    S.bodenN = E ? E.jetzt().n : 0;
    if (R) {
      const xs = R.map(q => q[0]),
        ys = R.map(q => q[1]),
        x0 = Math.min(...xs),
        y0 = Math.min(...ys),
        b = Math.max(...xs) - x0,
        h = Math.max(...ys) - y0,
        kahl = (x, y) => (E.an(x, y) || [0, 0])[1],
        da = [];
      for (let i = 0; i < 3000 && da.length < 11; i++) {
        const x = x0 + rnd() * b,
          y = y0 + rnd() * h;
        if (!innen(x, y, R, 0) || !(kahl(x, y) > 0.6) || haus(x, y)) continue;
        if (da.some(q => Math.hypot(q[0] - x, q[1] - y) < 2.6)) continue;
        da.push([x, y]);
        // the way the track runs: where a step either side is as bare
        let az = 0,
          top = -1;
        for (let k = 0; k < 8; k++) {
          const w = (k * Math.PI) / 8,
            c = 0.5 * Math.cos(w),
            q = 0.5 * Math.sin(w),
            v = kahl(x + c, y + q) + kahl(x - c, y - q);
          if (v > top) {
            top = v;
            az = w;
          }
        }
        lache(x, y, boden(x, y) + 0.018, 0.16 + 0.2 * rnd() * rnd(), az);
      }
    }
    for (const p of NOPATH.value ? [] : st.paths || [])
      for (let i = 1; i < p.length; i++) {
        const n = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 3.2;
        for (let k = 0; k < n; k++) {
          if (rnd() < 0.45) continue;
          const t = (k + rnd()) / n,
            x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t + (rnd() - 0.5) * 0.3,
            y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t + (rnd() - 0.5) * 0.3;
          if (haus(x, y)) continue;
          lache(
            x,
            y,
            boden(x, y) + 0.018,
            0.2 + 0.3 * rnd() * rnd(),
            Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0])
          );
        }
      }
    // planned gravel and stone: where a ray from above meets the thing itself, near the ground and level, all round the puddle – so it lies
    // on a drawn way however it winds, and at its height
    const bx = new THREE.Box3(),
      ray = new THREE.Raycaster(),
      runter = new THREE.Vector3(0, -1, 0);
    ray.camera = cam;
    let versuche = 160;
    for (const l of geplant()) {
      const o = l.it.o || {},
        was = l.it.typ + ' ' + (o.belag || '');
      if (!/kies|splitt|platz|weg|hof/.test(was) || /mulch|gras|rasen|holz|bohlen/.test(was)) continue;
      bx.setFromObject(l.group);
      if (bx.isEmpty()) continue;
      const w = o.w || 2,
        d = o.d || 2,
        hoehe = (lx, ly) => {
          const q = GB3D.toSite(l.r, lx, ly);
          ray.set(V(q[0], q[1], 0).setY(bx.max.y + 1), runter);
          const h = ray.intersectObject(l.group, true)[0];
          return h && h.point.y - bx.min.y < 0.35 && h.face && h.face.normal.y > 0.9 ? h.point.y : null;
        };
      for (
        let k = Math.min(6, Math.max(1, Math.round((w * d) / 6))), n = 5 * k;
        k > 0 && n > 0 && versuche > 0;
        n--, versuche--
      ) {
        const lx = (rnd() - 0.5) * w,
          ly = (rnd() - 0.5) * d,
          z = hoehe(lx, ly);
        if (z === null) continue;
        // as wide as the way lets it: all round there is the thing itself, and level
        let zz = z;
        const passt = r => {
          zz = z;
          for (let i = 0; i < 8; i++) {
            const v = hoehe(lx + 1.2 * r * Math.cos(i * 0.785), ly + 1.2 * r * Math.sin(i * 0.785));
            if (v === null || Math.abs(v - z) > 0.03) return false;
            zz = Math.max(zz, v);
          }
          return true;
        };
        let r = 0.26 + 0.3 * rnd();
        if (!passt(r) && !passt((r *= 0.6))) continue;
        const q = GB3D.toSite(l.r, lx, ly);
        lache(q[0], q[1], zz + 0.004, r, rnd() * 3.14, l.it.id);
        k--;
      }
    }
    if (PF) {
      G.remove(PF);
      PF.geometry.dispose();
    }
    S.pfuetzen = L.length;
    S.lachen = lachen; // (tests: where they lie, plan: the id of the planned thing or 0)
    if (!L.length) return (PF = null);
    PF = still(
      new THREE.Mesh(
        BufferGeometryUtils.mergeGeometries(L),
        PFM ||
          (PFM = plain({
            map: lachenBild(),
            // (nearly a mirror: the sky's own light in the picture is dim against the sunlit gravel – true water would look like a stain)
            color: 0x9c988f,
            metalness: 0.8,
            roughness: 0.04,
            transparent: true,
            opacity: 0.88,
            depthWrite: false,
            // (gbau/gb_weg3d.js draws its gravel by -2, -4 towards the eye: the water lies on it, not under it)
            polygonOffset: true,
            polygonOffsetFactor: -4,
            polygonOffsetUnits: -8,
          }))
      )
    );
    PF.receiveShadow = true;
    PF.name = 'stimmung-pfuetzen';
    PF.renderOrder = 2;
    G.add(PF);
    return PF;
  }
  let PFM = null;
  // where water drips: [[ax, ay, bx, by, height above the ground], …]. The sound of the drops has the eaves of every roof (audio/klang_haus.js,
  // KLANGHAUS): where it is there, one sees them fall where one hears them. Else worked out here: the long sides of the buildings of today,
  // the old tin garage on the slab (phase 0: its ridge runs north–south), the eaves of what is planned by its roof
  function kanten() {
    const L = [],
      K = window.KLANGHAUS,
      // a little outside the wall, away from the middle c
      seite = (a, b, c, z, aus) => {
        const mx = (a[0] + b[0]) / 2 - c[0],
          my = (a[1] + b[1]) / 2 - c[1],
          ml = Math.hypot(mx, my) || 1,
          x = (mx / ml) * aus,
          y = (my / ml) * aus;
        L.push([a[0] + x, a[1] + y, b[0] + x, b[1] + y, z]);
      };
    if (K && K.daecher) {
      // (its lines run along the walls for the buildings of today, along the roof's edge for what is planned)
      for (const r of K.daecher())
        for (const t of r.traufen || [])
          seite(
            [t[0], t[1]],
            [t[2], t[3]],
            r.c,
            r.plan ? r.h - boden(r.c[0], r.c[1]) : r.h,
            r.plan ? 0.02 : r.id === 'altegarage' ? 0.14 : 0.32
          );
      return L;
    }
    for (const b of (GPLAN.site() || {}).buildings || []) {
      // the old garage of phase 0: site() names it „garage“ on its slab, before V23b there was only the slab, under „pavillon“
      const alt = window.PHASE <= 0 && (b.key === 'garage' || b.key === 'pavillon'),
        F = b.key === 'pavillon' ? (alt ? b.platte : null) : b.foot;
      if (!F || F.length < 4) continue;
      const c = [F.reduce((q, p) => q + p[0], 0) / F.length, F.reduce((q, p) => q + p[1], 0) / F.length],
        lang = i => Math.hypot(F[i][0] - F[(i + 1) % 4][0], F[i][1] - F[(i + 1) % 4][1]),
        i = alt || lang(1) > lang(0) ? 1 : 0;
      for (const j of [i, i + 2])
        seite(F[j % 4], F[(j + 1) % 4], c, alt ? 2.2 : Math.max(1.9, Math.min(2.3, b.h - 0.75)), alt ? 0.13 : 0.32);
    }
    for (const l of geplant()) {
      const o = l.it.o || {},
        T = GBKAT.typ(l.it.typ);
      if (!T || (T.kind !== 'haus' && T.kind !== 'offen') || o.dach === 'pergola') continue;
      const u = o.ueb || 0.2,
        x = (o.w || 3) / 2 + u,
        y = (o.d || 3) / 2 + u,
        w = (p, q) => GB3D.toSite(l.r, p, q),
        z = o.h || 2.2;
      if (o.dach === 'sattel' && o.first !== 'traufe')
        L.push([...w(-x, -y), ...w(-x, y), z], [...w(x, -y), ...w(x, y), z]);
      else {
        L.push([...w(-x, -y), ...w(x, -y), z]);
        if (o.dach === 'sattel') L.push([...w(-x, y), ...w(x, y), z]);
      }
    }
    return L;
  }
  // the roofs in one number: a house just set or moved stands there a moment after its message
  function dachStand() {
    const K = window.KLANGHAUS;
    let s = 0;
    if (K && K.daecher) for (const r of K.daecher()) s += 1 + r.c[0] * 3.1 + r.c[1] * 7.7 + r.h + r.az * 0.01;
    return s;
  }
  function traufen() {
    ALT.traufe = false;
    S.dach = dachStand();
    const pos = [],
      s = [];
    for (const [ax, ay, bx, by, z] of kanten()) {
      const n = Math.round(Math.hypot(bx - ax, by - ay) * 8),
        g = boden((ax + bx) / 2, (ay + by) / 2);
      for (let i = 0; i < n; i++) {
        const t = rnd(),
          p = V(ax + (bx - ax) * t, ay + (by - ay) * t, g + z);
        pos.push(p.x, p.y, p.z);
        s.push(rnd(), z, 0.12 + 0.3 * rnd() * rnd(), rnd());
      }
    }
    if (TROPF) {
      G.remove(TROPF);
      TROPF.geometry.dispose();
    }
    S.tropfen = pos.length / 3;
    S.traufe = pos;
    if (!pos.length) return (TROPF = null);
    TROPF = punkte(pos, s, (TM = TM || punktMat()), 'stimmung-tropfen');
    TM.uniforms.uBox.value = 0;
    return TROPF;
  }
  let TM = null;
  // steam: three clouds one over the other above each warm thing
  function dampf() {
    ALT.dampf = false;
    const alt = DAMPF;
    if (alt) G.remove(alt.g);
    DAMPF = {
      g: new THREE.Group(),
      L: [],
      m: (alt && alt.m) || flach(wolkeBild()),
      geo: (alt && alt.geo) || new THREE.PlaneGeometry(1, 1),
    };
    const bx = new THREE.Box3(),
      quelle = (x, y, z, r) => {
        for (let k = 0; k < 4; k++) {
          const m = still(new THREE.Mesh(DAMPF.geo, DAMPF.m));
          m.renderOrder = 6;
          DAMPF.g.add(m);
          DAMPF.L.push({ m, x, y, z, r, k: k / 4 });
        }
      };
    for (const l of geplant()) {
      const t = l.it.typ;
      if (t !== 'badezuber' && t !== 'kompost') continue;
      bx.setFromObject(l.group);
      if (!bx.isEmpty())
        quelle(l.it.x, l.it.y, t === 'kompost' ? l.gz + 0.75 : l.gz + 0.95, t === 'kompost' ? 0.35 : 0.6);
    }
    S.dampf = DAMPF.L.length / 4;
    DAMPF.g.name = 'stimmung-dampf';
    G.add(DAMPF.g);
    return DAMPF;
  }
  function dampfen(t) {
    for (const q of DAMPF.L) {
      const u = (t * 0.16 + q.k) % 1;
      q.m.position.copy(
        V(q.x + Math.sin(q.k * 20 + t * 0.3) * q.r * 0.4, q.y + Math.cos(q.k * 31) * q.r * 0.4, q.z + u * 1.5)
      );
      // the four share a material: they come and go by their size
      const s = q.r * (0.7 + 1.9 * u) * Math.min(1, u * 6) * Math.min(1, (1 - u) * 4);
      q.m.scale.set(s * 1.3, s * 1.5, 1);
      q.m.quaternion.copy(cam.quaternion);
    }
  }
  // ---------------- a few times a second: what of it is there now ----------------
  let t = 0,
    zt = 0;
  for (const e of ['gbau:geaendert', 'gplan:geaendert', 'phase', 'gg:vorher'])
    KERN.on(e, () => {
      for (const k of Object.keys(ALT)) ALT[k] = true;
    });
  function schau(m, an) {
    if (m && m.visible !== an) {
      m.visible = an;
      markDirty();
    }
  }
  const hell = () => Math.min(1, 0.1 + 0.75 * scene.environmentIntensity + 0.06 * sun.intensity);
  function takt(dt) {
    t += dt;
    S.acc += dt;
    const an = STIMMUNG.aktiv();
    if (an !== S.an) {
      S.an = an;
      G.visible = an;
      S.acc = 1;
    }
    if (!an) return;
    const walk = P.mode === 'walk',
      Q = STIMMUNG.S;
    if (S.acc > 0.25) {
      S.acc = 0;
      if (!S.warm) {
        // the one new program is made now, in the background, not at the first glint
        S.warm = true;
        tau();
        warmUp(G);
      }
      const innenraum = !!(window.inHouseNow && window.inHouseNow()),
        nah = walk || P.r < 10,
        rain = WETTER.S.cur.rain,
        nass = WETTER.S.wet * (1 - WETTER.S.snowC);
      // dew and webs
      // … and after a shower the same grains are its last drops, flashing in the sun
      const glanz = Math.max(Q.tau, 0.9 * Q.frisch * sst(0.4, 0.8, nass)),
        td = nah && !innenraum && glanz > 0.04;
      schau(TAU, td);
      if (td) {
        const u = TAU.material.uniforms,
          x = walk ? P.x : P.tgt[0],
          y = walk ? P.y : P.tgt[1];
        u.uZ.value = walk ? P.feet : boden(x, y);
        u.uN.value = window.NAH && RENDER.tier !== 'schnell' ? 2.6 : 0.9;
        u.uK.value = 0.95 * glanz * hell();
        u.uS.value.copy(sunDir).normalize();
        const c = sun.color,
          h = 0.3 + 1.3 * hell() + 0.8 * sun.intensity;
        u.uC.value.setRGB(0.5 * h + 0.5 * h * c.r, 0.5 * h + 0.5 * h * c.g, 0.55 * h + 0.45 * h * c.b);
      }
      // webs: only with the dew, and only once the morning lights them
      const licht = Q.tau * sst(-5, 3, DN.state ? DN.state.sunEl : -90) * (DN.state && DN.state.sunAz < 180 ? 1 : 0),
        tn = td && licht > 0.15;
      if (tn && ALT.netze) netze();
      schau(NETZ, tn);
      if (tn && NETZ) {
        NETZ.material.opacity = 0.5 * licht;
        NETZ.material.color.setScalar(0.3 + 0.7 * hell());
      }
      // mist over the brook
      const nb = Q.nebel > 0.12;
      if (nb) schwaden();
      if (SCHW) schau(SCHW.g, nb);
      if (nb) {
        SCHW.k = Math.min(0.7, 0.75 * Q.nebel);
        for (const m of SCHW.L) m.material.color.copy(scene.fog.color).multiplyScalar(1.06);
      }
      // puddles
      const pn = nass > 0.45;
      // (the map of the ground is worked out in small steps: built again when it has changed)
      if (pn && (ALT.pf || (NOPATH.value && window.BODENECHT && window.BODENECHT.jetzt().n !== S.bodenN))) pfuetzen();
      schau(PF, pn);
      if (PF && pn) PFM.opacity = 0.88 * sst(0.45, 0.8, nass);
      // drips
      const tr = walk && nass > 0.35 && (rain > 0.1 || nass > 0.5);
      if (tr && (ALT.traufe || dachStand() !== S.dach)) traufen();
      let nahT = false;
      if (tr && TROPF)
        for (let i = 0; i < S.traufe.length && !nahT; i += 15)
          nahT = Math.hypot(S.traufe[i] - cam.position.x, S.traufe[i + 2] - cam.position.z) < 13;
      S.nahT = nahT;
      schau(TROPF, nahT);
      if (nahT) {
        const u = TM.uniforms;
        u.uK.value = 0.85 * Math.min(1, nass * 1.2);
        u.uM.value = rain > 0.1 ? 1.4 + 1.6 * Math.min(1, rain / 3) : 0.5 + 0.5 * nass;
        u.uC.value.copy(scene.fog.color).multiplyScalar(1.5);
      }
      // steam
      const w = WETTER.S.w,
        kalt = (w && Number.isFinite(w.temp) && w.temp < 9) || Q.nebel > 0.25,
        da = kalt && rain < 0.1;
      if (da && ALT.dampf) dampf();
      if (DAMPF) schau(DAMPF.g, da && DAMPF.L.length > 0);
      if (DAMPF && da) {
        DAMPF.m.opacity = 0.42;
        DAMPF.m.color.setScalar(0.3 + 0.8 * hell());
      }
    }
    // what moves: only near the walker, fifteen pictures a second are enough for it (while it rains every one is drawn anyway); the mist
    // banks and the steam seen from afar turn with the eye
    zt += dt;
    const nun = zt > 1 / 15;
    if (nun) zt = 0;
    if (S.nahT && TROPF && TROPF.visible) {
      if (nun || WETTER.S.cur.rain > 0.1) TM.uniforms.uT.value = t % 3600;
      if (nun) markDirty();
    }
    if (DAMPF && DAMPF.g.visible && DAMPF.L.length) {
      const nahD = walk && DAMPF.L.some(q => Math.hypot(q.x - P.x, q.y - P.y) < 14);
      dampfen(nahD ? t : 3.7);
      if (nahD && nun) markDirty();
    }
    if (SCHW && SCHW.g.visible)
      for (const m of SCHW.L) {
        const dx = cam.position.x - m.position.x,
          dz = cam.position.z - m.position.z;
        m.rotation.y = Math.atan2(dx, dz);
        // (v26-blick: close by one sees through it. From the gate a bank stood in the ditch like a white road, cut off sharp by the edge of its bank)
        const k = THREE.MathUtils.smoothstep(Math.hypot(dx, dz), 6, 20);
        m.material.opacity = (SCHW.k || 0) * k;
        m.visible = k > 0.01;
      }
  }
  KERN.tick(dt => {
    // how high the picture is in pixels, for the grains' size
    const h = innerHeight * Math.min(devicePixelRatio || 1, 1.5),
      f = h / (2 * Math.tan(((cam.fov || 60) * Math.PI) / 360));
    if (TAU) TAU.material.uniforms.uPx.value = f;
    if (TM) TM.uniforms.uPx.value = f;
    takt(dt);
  }, 'render/stimmung_dinge');
  return {
    S,
    G,
    state: () => ({ ...S, traufe: undefined, lachen: undefined, sicht: G.children.map(c => [c.name, c.visible]) }),
  };
})();
window.STIMDINGE = STIMDINGE;
