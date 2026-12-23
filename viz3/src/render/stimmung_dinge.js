// ===================== natur-stimmung: what a mood leaves lying about – dew, webs, mist wisps, puddles, drips, steam (STIMDINGE) =====================
// Small things of a moment in the garden, only while one is in the garden mode and only when their hour has come (render/stimmung.js):
//   dew       a few thousand grains on the grass round the eye, each flashing when one looks at it from the right side – a still view
//             stands still, a step makes the meadow glitter; most against the sun, gone by about nine
//   webs      sheet webs in the meadow, seen only while the dew is on them
//   wisps     soft banks of mist along the brook, where the cold air gathers
//   puddles   on the trodden ways and on planned gravel after rain, dark water that shows the sky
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
import { GPLAN } from '../gplan/gplan.js';
import { P } from '../game/walkable.js';
import { WETTER } from '../wetter/wetter.js';
import { warmUp } from './render.js';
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
    uS: { value: new THREE.Vector3(0, 1, 0) },
    uC: { value: new THREE.Color(1, 1, 1) },
  });
  function punktMat() {
    return new THREE.ShaderMaterial({
      uniforms: U(),
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: `attribute vec4 aS; uniform float uK, uT, uPx, uBox, uZ; uniform vec3 uS; varying float vA, vF;
        void main(){ vec3 p; float px; vF = 0.0; vA = 0.0;
          if (uBox > 0.0) {
            // a grain of dew: its place wraps round the eye; it flashes where its own little mirror meets the eye
            vec2 c = cameraPosition.xz, q = aS.xy * uBox; q = c + mod(q - c + 0.5 * uBox, uBox) - 0.5 * uBox;
            p = vec3(q.x, uZ + 0.02 + 0.17 * aS.z * aS.z, q.y);
            vec3 v = cameraPosition - p; float d = length(v); v /= d;
            float f = fract(dot(v, vec3(37.0, 23.0, 31.0) * (0.4 + aS.w)) + aS.z * 17.0);
            float g = smoothstep(0.86, 1.0, f), b = 0.45 + 1.1 * pow(max(dot(-v, uS), 0.0), 2.0);
            vA = uK * b * (0.1 + 0.9 * g) * (1.0 - smoothstep(0.32 * uBox, 0.5 * uBox, d)) * smoothstep(0.5, 1.2, d);
            px = clamp(uPx * 0.006 / d, 1.2, 4.0) * (0.75 + 0.7 * g);
          } else {
            // a drip: it gathers at the eaves, hangs, falls (aS: a phase, the height it falls, how often, a size)
            float T = sqrt(aS.y / 4.9), u = fract(uT * aS.z + aS.x) / aS.z - 0.9; p = position;
            if (u > 0.0) { p.y -= 4.9 * u * u; vF = 1.0; if (u > T) p.y = -1e4; }
            float d = distance(cameraPosition, p); vA = uK * (1.0 - smoothstep(9.0, 15.0, d)) * (u > 0.0 ? 0.8 : smoothstep(-0.9, 0.0, u));
            px = clamp(uPx * (0.007 + 0.004 * aS.w) / d, 1.5, 9.0) * (1.0 + 1.4 * vF);
          }
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_PointSize = px;
          if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `uniform vec3 uC; varying float vA, vF;
        void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; q.x *= 1.0 + 3.2 * vF; float a = vA * (1.0 - smoothstep(0.15, 1.0, dot(q, q)));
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
      // (hardly any milk between the threads: with more they lay on the lawn as white discs – seen in the test pictures, auge 23.12.2026)
      g.addColorStop(0, 'rgba(255,255,255,.12)');
      g.addColorStop(0.55, 'rgba(255,255,255,.06)');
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
  let TAU = null,
    TROPF = null,
    NETZ = null,
    PF = null,
    SCHW = null,
    DAMPF = null;
  function tau() {
    if (TAU) return TAU;
    const n = 3600,
      s = [];
    for (let i = 0; i < n * 4; i++) s.push(rnd());
    return (TAU = punkte(new Array(n * 3).fill(0), s, punktMat(), 'stimmung-tau'));
  }
  // where a web or a grain may lie: open grass, no building, no trodden way
  function frei(x, y) {
    const st = GPLAN.site();
    if (!st) return false;
    for (const b of st.buildings || []) if (b.foot && innen(x, y, b.foot, 0.6)) return false;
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
    if (NETZ) return NETZ;
    const L = [];
    for (let i = 0; i < 260 && L.length < 46; i++) {
      const x = -15 + rnd() * 30,
        y = -34 + rnd() * 56;
      if (!frei(x, y)) continue;
      const g = new THREE.PlaneGeometry(1, 1),
        d = 0.07 + 0.08 * rnd(); // a hand or two across
      g.rotateX(-Math.PI / 2);
      g.scale(d * 2, 1, d * 1.6);
      g.rotateX((rnd() - 0.5) * 0.3);
      g.rotateZ((rnd() - 0.5) * 0.3);
      g.rotateY(rnd() * 6.28);
      const p = V(x, y, boden(x, y) + 0.1 + 0.08 * rnd());
      g.translate(p.x, p.y, p.z);
      L.push(g);
    }
    if (!L.length) return null;
    NETZ = still(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(L), flach(netzBild())));
    NETZ.name = 'stimmung-netze';
    NETZ.renderOrder = 5;
    S.netze = L.length;
    G.add(NETZ);
    return NETZ;
  }
  function schwaden() {
    if (SCHW) return SCHW;
    const t = schwadenBild(),
      g = new THREE.PlaneGeometry(1, 1),
      T0 = STREAM.TB;
    SCHW = { g: new THREE.Group(), m: flach(t), L: [] };
    SCHW.g.name = 'stimmung-schwaden';
    for (let i = 0; i < 9; i++) {
      const q = STREAM.wpt(T0 - 34 + i * 7.5 + 3 * rnd(), STREAM.cOff(T0 - 34 + i * 7.5)),
        w = 7 + 5 * rnd(),
        h = 1.1 + 0.8 * rnd(),
        m = still(new THREE.Mesh(g, SCHW.m));
      m.position.copy(V(q[0], q[1], boden(q[0], q[1]) + h * 0.36));
      m.scale.set(w, h, 1);
      m.renderOrder = 6;
      SCHW.g.add(m);
      SCHW.L.push(m);
    }
    G.add(SCHW.g);
    return SCHW;
  }
  // puddles: an uneven round outline, its water level a hair above the way
  function pfuetzen() {
    const L = [],
      lache = (x, y, z, r) => {
        const s = new THREE.Shape(),
          n = 22,
          a0 = rnd() * 6.28,
          w1 = 0.16 + 0.14 * rnd(),
          w2 = 0.1 * rnd(),
          st = 0.5 + 0.35 * rnd();
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * 6.2832,
            q = r * (1 + w1 * Math.sin(2 * a + a0) + w2 * Math.sin(3 * a + 2 * a0) + 0.05 * Math.sin(7 * a + a0));
          s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q * st);
        }
        const g = new THREE.ShapeGeometry(s, 4);
        g.rotateX(-Math.PI / 2);
        g.rotateY(rnd() * 6.28);
        const p = V(x, y, z);
        g.translate(p.x, p.y, p.z);
        L.push(g);
      };
    const st = GPLAN.site() || {},
      haus = (x, y) => (st.buildings || []).some(b => b.foot && innen(x, y, b.foot, 0.5));
    // today the garden has no gravel ways, only the ones people have trodden in the lawn (natur-boden): water stands where the earth is bare
    const E = NOPATH.value ? window.BODENECHT : null,
      R = E && st.boundary && st.boundary.length > 2 ? st.boundary : null;
    if (R) {
      const xs = R.map(q => q[0]),
        ys = R.map(q => q[1]),
        x0 = Math.min(...xs),
        y0 = Math.min(...ys),
        da = [];
      for (let i = 0; i < 3000 && da.length < 9; i++) {
        const x = x0 + rnd() * (Math.max(...xs) - x0),
          y = y0 + rnd() * (Math.max(...ys) - y0),
          k = innen(x, y, R, 0) && E.an(x, y);
        if (!k || !(k[1] > 0.6) || haus(x, y) || da.some(q => Math.hypot(q[0] - x, q[1] - y) < 2.6)) continue;
        da.push([x, y]);
        lache(x, y, boden(x, y) + 0.018, 0.12 + 0.14 * rnd());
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
          lache(x, y, boden(x, y) + 0.018, 0.16 + 0.22 * rnd());
        }
      }
    // planned gravel and stone
    const bx = new THREE.Box3();
    for (const l of GB3D.LIVE.values()) {
      const it = l.it;
      if (!it || !/kies|splitt|platz|weg|hof/.test(it.typ + ' ' + ((it.o && it.o.belag) || '')) || !l.group) continue;
      if (/mulch|gras|rasen|holz|bohlen/.test((it.o && it.o.belag) || it.typ)) continue;
      bx.setFromObject(l.group);
      if (bx.isEmpty() || bx.max.y - l.gz > 0.4) continue; // (a seat with its table: no level to trust)
      const w = (it.o && it.o.w) || 2,
        d = (it.o && it.o.d) || 2,
        n = Math.min(9, Math.max(1, Math.round((w * d) / 5)));
      for (let k = 0; k < n; k++) {
        const q = GB3D.toSite(l.r, (rnd() - 0.5) * w * 0.7, (rnd() - 0.5) * d * 0.7);
        lache(q[0], q[1], bx.max.y + 0.004, Math.min(0.16 + 0.34 * rnd(), Math.min(w, d) * 0.28));
      }
    }
    if (PF) {
      G.remove(PF);
      PF.geometry.dispose();
    }
    if (!L.length) return (PF = null);
    PF = still(
      new THREE.Mesh(
        BufferGeometryUtils.mergeGeometries(L),
        PFM || (PFM = plain({ color: 0x24251f, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.8 }))
      )
    );
    PF.receiveShadow = true;
    PF.name = 'stimmung-pfuetzen';
    PF.renderOrder = 2;
    S.pfuetzen = L.length;
    G.add(PF);
    return PF;
  }
  let PFM = null;
  // drips: along the two long eaves of every building of today and of the planned houses
  function traufen() {
    const pos = [],
      s = [],
      kante = (a, b, c, z) => {
        // a little outside the wall, away from the middle c
        const mx = (a[0] + b[0]) / 2 - c[0],
          my = (a[1] + b[1]) / 2 - c[1],
          ml = Math.hypot(mx, my) || 1,
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = Math.round(L * 5),
          g = boden((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        for (let i = 0; i < n; i++) {
          const t = rnd(),
            p = V(a[0] + (b[0] - a[0]) * t + (mx / ml) * 0.32, a[1] + (b[1] - a[1]) * t + (my / ml) * 0.32, g + z);
          pos.push(p.x, p.y, p.z);
          s.push(rnd(), z, 0.12 + 0.3 * rnd() * rnd(), rnd());
        }
      },
      haus = (F, z) => {
        if (F.length < 4) return;
        const c = [F.reduce((q, p) => q + p[0], 0) / F.length, F.reduce((q, p) => q + p[1], 0) / F.length],
          K = F.map((p, i) => [p, F[(i + 1) % F.length]]).sort(
            (p, q) =>
              Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) - Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])
          );
        kante(K[0][0], K[0][1], c, z);
        kante(K[1][0], K[1][1], c, z);
      };
    for (const b of (GPLAN.site() || {}).buildings || [])
      if (b.foot && b.h < 5) haus(b.foot, Math.max(1.9, Math.min(2.3, b.h - 0.75)));
    for (const l of GB3D.LIVE.values()) {
      const R = l.B && l.B.innen && l.B.innen.raum;
      if (!R || !(R.hw > 0.8 && R.hd > 0.8)) continue;
      haus(
        [
          [-R.hw, -R.hd],
          [R.hw, -R.hd],
          [R.hw, R.hd],
          [-R.hw, R.hd],
        ].map(q => GB3D.toSite(l.r, q[0], q[1])),
        2
      );
    }
    if (TROPF) {
      G.remove(TROPF);
      TROPF.geometry.dispose();
    }
    if (!pos.length) return (TROPF = null);
    TROPF = punkte(pos, s, (TM = TM || punktMat()), 'stimmung-tropfen');
    TM.uniforms.uBox.value = 0;
    S.tropfen = pos.length / 3;
    S.traufe = pos;
    return TROPF;
  }
  let TM = null;
  // steam: three clouds one over the other above each warm thing
  function dampf() {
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
    for (const l of GB3D.LIVE.values()) {
      const t = l.it && l.it.typ;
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
  let neu = true,
    t = 0;
  for (const e of ['gbau:geaendert', 'gplan:geaendert', 'phase']) KERN.on(e, () => (neu = true));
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
      neu = true;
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
        nah = walk || P.r < 26,
        rain = WETTER.S.cur.rain,
        nass = WETTER.S.wet * (1 - WETTER.S.snowC);
      // dew and webs
      const td = nah && !innenraum && Q.tau > 0.04;
      schau(TAU, td);
      if (td) {
        const u = TAU.material.uniforms,
          x = walk ? P.x : P.tgt[0],
          y = walk ? P.y : P.tgt[1];
        u.uZ.value = walk ? P.feet : boden(x, y);
        u.uK.value = 0.95 * Q.tau * hell();
        u.uS.value.copy(sunDir).normalize();
        const c = sun.color,
          h = 1.1 + 0.5 * sun.intensity;
        u.uC.value.setRGB(0.5 * h + 0.5 * h * c.r, 0.5 * h + 0.5 * h * c.g, 0.55 * h + 0.45 * h * c.b);
      }
      // (the webs glint in the low light of the morning; in the dusk, when the dew falls again, nobody sees one)
      const tn = Q.tau * sst(0.3, 0.6, hell());
      if (td && tn > 0.2) netze();
      schau(NETZ, td && tn > 0.2);
      if (NETZ && NETZ.visible) {
        NETZ.material.opacity = 0.4 * tn;
        NETZ.material.color.setScalar(0.35 + 0.85 * hell());
      }
      // mist over the brook
      const nb = Q.nebel > 0.12;
      if (nb) schwaden();
      if (SCHW) schau(SCHW.g, nb);
      if (nb) {
        SCHW.m.opacity = Math.min(0.7, 0.75 * Q.nebel);
        SCHW.m.color.copy(scene.fog.color).multiplyScalar(1.06);
      }
      // puddles
      const pn = nass > 0.45;
      if (pn && (neu || !PF)) pfuetzen();
      schau(PF, pn);
      if (PF && pn) PFM.opacity = 0.82 * sst(0.45, 0.8, nass);
      // drips
      const tr = walk && nass > 0.35 && (rain > 0.1 || nass > 0.5);
      if (tr && (neu || !TROPF)) traufen();
      let nahT = false;
      if (tr && TROPF)
        for (let i = 0; i < S.traufe.length && !nahT; i += 15)
          nahT = Math.hypot(S.traufe[i] - cam.position.x, S.traufe[i + 2] - cam.position.z) < 13;
      S.nahT = nahT;
      schau(TROPF, nahT);
      if (nahT) {
        const u = TM.uniforms;
        u.uK.value = 0.85 * Math.min(1, nass * 1.2);
        u.uC.value.copy(scene.fog.color).multiplyScalar(1.5);
      }
      // steam
      const w = WETTER.S.w,
        kalt = (w && Number.isFinite(w.temp) && w.temp < 9) || Q.nebel > 0.25,
        da = kalt && rain < 0.1;
      if (da && (neu || !DAMPF)) dampf();
      if (DAMPF) schau(DAMPF.g, da && DAMPF.L.length > 0);
      if (DAMPF && da) {
        DAMPF.m.opacity = 0.42;
        DAMPF.m.color.setScalar(0.3 + 0.8 * hell());
      }
      neu = false;
    }
    // what moves: only near the walker; the mist banks and the steam seen from afar turn with the eye
    if (S.nahT && TROPF && TROPF.visible) {
      TM.uniforms.uT.value = t % 3600;
      markDirty();
    }
    if (DAMPF && DAMPF.g.visible && DAMPF.L.length) {
      const nahD = walk && DAMPF.L.some(q => Math.hypot(q.x - P.x, q.y - P.y) < 14);
      dampfen(nahD ? t : 3.7);
      if (nahD) markDirty();
    }
    if (SCHW && SCHW.g.visible)
      for (const m of SCHW.L) m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z);
  }
  KERN.tick(dt => {
    // how high the picture is in pixels, for the grains' size
    const h = innerHeight * Math.min(devicePixelRatio || 1, 1.5),
      f = h / (2 * Math.tan(((cam.fov || 60) * Math.PI) / 360));
    if (TAU) TAU.material.uniforms.uPx.value = f;
    if (TM) TM.uniforms.uPx.value = f;
    takt(dt);
  }, 'render/stimmung_dinge');
  return { S, G, state: () => ({ ...S, traufe: undefined, sicht: G.children.map(c => [c.name, c.visible]) }) };
})();
window.STIMDINGE = STIMDINGE;
