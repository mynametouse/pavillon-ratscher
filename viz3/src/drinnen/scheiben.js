// ===================== v25-drinnen: windows in the cold – ice flowers, breath on the panes (RAUMSCHEIBEN) =====================
// Falko, 23.12.2026: „Details und Realismus. Detailverliebtheit ist wirklich enorm wichtig.“ In winter one sees it at the windows first how a room is: below
// −1 °C ice flowers grow from the edges of a pane nobody heats behind; light the stove or a lamp and they melt, the pane mists over from below instead,
// drops run down – and on one of them somebody has drawn a heart with a finger. In summer there is none of it.
// Of the room that has its light (drinnen/raumlicht.js) every pane gets one face more, on its inner side, all of them one mesh: one draw call in the cold, none
// else. The kind of material that is there already (a picture with see-through edges); by day the sky shines through the ice from behind, in the evening the lamp
// lights it from the front.
//   RAUMSCHEIBEN.S { art: '' | 'eis' | 'dunst', k: how much, n: panes }          RAUMSCHEIBEN.grad   another temperature (tests), null: the weather's
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { ANISO, markDirty, plain } from '../core/assets.js';
import { KERN } from '../core/kern.js';
import { GLAS } from '../garden/site_base.js';
import { GB3D } from '../gbau/gb_3d.js';
import { DN } from '../time/daynight.js';
import { RAUMREIN as RR } from './raum_rein.js';
import { RAUMLICHT } from './raumlicht.js';
export const RAUMSCHEIBEN = (() => {
  const S = { art: '', k: 0, n: 0, grad: 0 };
  const N = 256;
  let me = null,
    fuer = '', // the room the mesh was made for
    test = null;
  const sst = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // ---------------- the picture: [0] ice flowers, [1] mist and drops, [2] the same with a heart ----------------
  function bild() {
    const c = document.createElement('canvas');
    c.width = 3 * N;
    c.height = N;
    const q = c.getContext('2d');
    let s = 1223;
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    // ---- ice: a haze along the edges, out of it ferns that bend as they grow, side shoots on both sides, theirs again ----
    q.save();
    q.beginPath();
    q.rect(0, 0, N, N);
    q.clip();
    for (const [x0, y0, x1, y1, a] of [
      [0, 0, 40, 0, 0.55],
      [N, 0, N - 40, 0, 0.55],
      [0, N, 0, N - 70, 0.78],
      [0, 0, 0, 28, 0.36],
    ]) {
      const g = q.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgba(240,246,252,${a})`);
      g.addColorStop(0.45, `rgba(240,246,252,${a * 0.36})`);
      g.addColorStop(1, 'rgba(240,246,252,0)');
      q.fillStyle = g;
      q.fillRect(0, 0, N, N);
    }
    const zweig = (x, y, w, l, tief) => {
      const n = Math.max(3, Math.round(l / 3.4)),
        bieg = (r() - 0.5) * (tief ? 0.05 : 0.075);
      for (let i = 0; i < n; i++) {
        const k = 1 - i / n,
          nx = x + (Math.cos(w) * l) / n,
          ny = y + (Math.sin(w) * l) / n;
        // (a crystal is a little relief: a grey-blue edge in its shade, else white ferns are lost before a white garden)
        const br = (tief === 0 ? 2.1 : tief === 1 ? 1.15 : 0.7) * (0.4 + 0.6 * k),
          st = (0.34 + 0.52 * k) * (tief === 2 ? 0.7 : 1);
        for (const [d, f, b2] of [
          [0.9, `rgba(74,98,124,${(st * 0.62).toFixed(3)})`, br * 1.15],
          [0, `rgba(248,251,255,${st.toFixed(3)})`, br],
        ]) {
          q.strokeStyle = f;
          q.lineWidth = b2;
          q.beginPath();
          q.moveTo(x + d, y + d);
          q.lineTo(nx + d, ny + d);
          q.stroke();
        }
        if (tief < 2 && i % (tief ? 2 : 1) === 0 && i < n - 1)
          for (const sd of [-1, 1])
            if (r() < 0.86)
              zweig(nx, ny, w + sd * (0.82 + 0.25 * r()), l * (tief ? 0.26 : 0.34) * (0.35 + 0.65 * k), tief + 1);
        x = nx;
        y = ny;
        w += bieg;
      }
    };
    for (let i = 0; i < 30; i++) {
      const unten = i < 15,
        links = i % 2 === 0;
      if (unten) zweig(r() * N, N + 2, -Math.PI / 2 + (r() - 0.5) * 1.3, 60 + r() * 84, 0);
      else
        zweig(
          links ? -2 : N + 2,
          40 + r() * (N - 40),
          (links ? 0 : Math.PI) + (links ? -1 : 1) * (0.15 + r() * 0.7),
          34 + r() * 60,
          0
        );
    }
    q.restore();
    // ---- mist: thick below, thin above, thousands of tiny drops; the larger ones have run and left a clear track ----
    for (let f = 1; f < 3; f++) {
      q.save();
      q.beginPath();
      q.rect(f * N, 0, N, N);
      q.clip();
      q.translate(f * N, 0);
      const g = q.createLinearGradient(0, N, 0, 0);
      g.addColorStop(0, 'rgba(226,232,236,.74)');
      g.addColorStop(0.35, 'rgba(226,232,236,.5)');
      g.addColorStop(0.72, 'rgba(226,232,236,.17)');
      g.addColorStop(1, 'rgba(226,232,236,.05)');
      q.fillStyle = g;
      q.fillRect(0, 0, N, N);
      for (let i = 0; i < 2600; i++) {
        const y = N * Math.pow(r(), 0.6),
          k = r();
        q.fillStyle = k < 0.55 ? `rgba(250,253,255,${0.14 + 0.3 * r()})` : `rgba(120,132,140,${0.1 + 0.18 * r()})`;
        q.beginPath();
        q.arc(r() * N, y, 0.4 + 1.1 * r() * r(), 0, 7);
        q.fill();
      }
      for (let i = 0; i < 11; i++) {
        let x = 10 + r() * (N - 20),
          y = 70 + r() * 90;
        const ende = Math.min(N - 3, y + 40 + r() * 120);
        q.globalCompositeOperation = 'destination-out';
        while (y < ende) {
          q.fillStyle = 'rgba(0,0,0,.42)';
          q.beginPath();
          q.arc(x, y, 1.2 + 0.5 * r(), 0, 7);
          q.fill();
          y += 1.3;
          x += (r() - 0.5) * 0.9;
        }
        q.globalCompositeOperation = 'source-over';
        q.fillStyle = 'rgba(252,254,255,.85)';
        q.beginPath();
        q.arc(x, y, 2, 0, 7);
        q.fill();
        q.fillStyle = 'rgba(96,108,116,.4)';
        q.beginPath();
        q.arc(x - 0.4, y - 0.8, 1.2, 0, 7);
        q.fill();
      }
      if (f === 2) {
        // a heart, drawn with one finger, a little crooked
        q.globalCompositeOperation = 'destination-out';
        q.strokeStyle = 'rgba(0,0,0,.8)';
        q.lineWidth = 7;
        q.lineCap = q.lineJoin = 'round';
        q.beginPath();
        q.moveTo(128, 214);
        q.bezierCurveTo(84, 182, 78, 144, 101, 138);
        q.bezierCurveTo(118, 134, 127, 148, 129, 160);
        q.bezierCurveTo(133, 146, 146, 134, 162, 141);
        q.bezierCurveTo(182, 151, 172, 186, 131, 211);
        q.stroke();
        q.globalCompositeOperation = 'source-over';
      }
      q.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    return t;
  }
  // ---------------- the panes of a room, in its own frame: { n: into the room, V: [[point, u, v] …], T: triangles, unten, hoch } ----------------
  const V3 = new THREE.Vector3();
  function felder(E) {
    const R = E.sol.R,
      F = E.rahmen(),
      out = [],
      m = R.teile.reduce(
        (a, T) => a.map((v, i) => v + (T.box[2 * i] + T.box[2 * i + 1]) / 2 / R.teile.length),
        [0, 0, 0]
      );
    // a level or standing rectangle: its middle, along (level), up, half sizes
    const nimm = (c, u, hu, hv) => {
      if (hu < 0.09 || hv < 0.09 || out.length > 40 || RR.tiefe(R, ...c) < -0.32) return;
      let n = [-u[1], u[0], 0];
      if (n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) < 0) n = n.map(v => -v);
      if (RR.tiefe(R, c[0] + n[0] * 0.35, c[1] + n[1] * 0.35, c[2]) < 0.02) return;
      const p = c.map((v, i) => v + n[i] * 0.0075);
      out.push({
        n,
        V: [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([a, b]) => [[p[0] + u[0] * hu * a, p[1] + u[1] * hu * a, p[2] + hv * b], (a + 1) / 2, (b + 1) / 2]),
        T: [0, 1, 2, 0, 2, 3],
        unten: c[2] - hv,
        hoch: 2 * hv,
      });
    };
    // a pane of any other outline (round windows): the triangles of its two faces, taken on the inner side
    const nimmNetz = p => {
      const { pos, nor, n: nt } = p.netz,
        b = p.a,
        c = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2],
        [dx, dy] = [b[1] - b[0], b[3] - b[2]];
      if (Math.min(dx, dy) > 0.12 || b[5] - b[4] < 0.18 || RR.tiefe(R, ...c) < -0.32) return;
      let n = dx > dy ? [0, 1, 0] : [1, 0, 0];
      if (n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) < 0) n = n.map(v => -v);
      const V = [];
      for (let i = 0; i < nt * 3; i++) {
        // (its points as three has them: x, z, −y)
        if (nor[i * 3] * n[0] - nor[i * 3 + 2] * n[1] < 0.9) continue;
        const q = [pos[i * 3] + n[0] * 0.004, -pos[i * 3 + 2] + n[1] * 0.004, pos[i * 3 + 1]];
        V.push([q, dx > dy ? (q[0] - b[0]) / dx : (q[1] - b[2]) / dy, (q[2] - b[4]) / (b[5] - b[4])]);
      }
      if (V.length < 3 || V.length % 3) return;
      out.push({ n, V, T: V.map((_, i) => i), unten: b[4], hoch: b[5] - b[4] });
    };
    const L = GB3D.LIVE.get(E.id);
    if (L) {
      for (const p of L.B.parts || []) {
        const b = p.a;
        if (p.m !== 'glas' || !b) continue;
        if (p.netz) {
          nimmNetz(p);
          continue;
        }
        const [dx, dy] = [b[1] - b[0], b[3] - b[2]],
          c = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2];
        if (Math.min(dx, dy) > 0.05) continue;
        nimm(c, dx > dy ? [1, 0, 0] : [0, 1, 0], Math.max(dx, dy) / 2, (b[5] - b[4]) / 2);
      }
      return { out, F };
    }
    for (const q of GLAS) {
      let o = q.g;
      while (o && o !== scene) o = o.visible === false ? null : o.parent;
      if (!o) continue;
      for (const [p0, p1] of q.felder) {
        // (three's x, y, z = the garden's x, z, −y; then into the room's frame)
        const ort = (a, z) => {
          V3.set(q.run === 'x' ? a : q.tc, z, q.run === 'x' ? -q.tc : -a).applyMatrix4(q.g.matrixWorld);
          const dx = V3.x - F.cx,
            dy = -V3.z - F.cy;
          return [dx * F.c + dy * F.s, -dx * F.s + dy * F.c, V3.y - (F.z || 0)];
        };
        const zm = (q.z0 + q.z1) / 2,
          a = ort(p0, zm),
          b = ort(p1, zm),
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        nimm(
          a.map((v, i) => (v + b[i]) / 2),
          [(b[0] - a[0]) / l, (b[1] - a[1]) / l, 0],
          l / 2,
          (q.z1 - q.z0) / 2
        );
      }
    }
    return { out, F };
  }
  function baue(E, art, vorn) {
    const { out, F } = felder(E),
      nv = out.reduce((s, q) => s + q.V.length, 0),
      P = new Float32Array(nv * 3),
      M = new Float32Array(nv * 3),
      U = new Float32Array(nv * 2),
      I = [];
    let v0 = 0;
    // one pane a room carries the heart: one that is neither tiny nor a shop window, at the height of a hand
    const herz = art === 'dunst' ? out.findIndex(q => q.hoch > 0.4 && q.unten < 1.75) : -1;
    out.forEach((q, i) => {
      const f = art === 'eis' ? 0 : i === herz ? 2 : 1,
        sp = f === 0 && i % 2, // (every second one the other way round)
        d = vorn ? 1 : -1;
      q.V.forEach(([p, u, v], k) => {
        P.set([F.cx + p[0] * F.c - p[1] * F.s, p[2] + (F.z || 0), -(F.cy + p[0] * F.s + p[1] * F.c)], (v0 + k) * 3);
        M.set([d * (q.n[0] * F.c - q.n[1] * F.s), 0, -d * (q.n[0] * F.s + q.n[1] * F.c)], (v0 + k) * 3);
        U.set([(f + 0.004 + 0.992 * (sp ? 1 - u : u)) / 3, 0.004 + 0.992 * v], (v0 + k) * 2);
      });
      // its front looks into the room
      const rein = new THREE.Vector3(q.n[0] * F.c - q.n[1] * F.s, 0, -(q.n[0] * F.s + q.n[1] * F.c));
      for (let t = 0; t < q.T.length; t += 3) {
        const D = q.T.slice(t, t + 3).map(k => v0 + k),
          [a, b, c] = D.map(k => new THREE.Vector3().fromArray(P, k * 3));
        I.push(...(b.sub(a).cross(c.sub(a)).dot(rein) > 0 ? D : [D[0], D[2], D[1]]));
      }
      v0 += q.V.length;
    });
    if (!me) {
      const m = plain({ map: bild(), transparent: true, depthWrite: false, roughness: 0.7 });
      m.name = 'raum-scheiben';
      me = new THREE.Mesh(new THREE.BufferGeometry(), m);
      me.name = 'raum-scheiben';
      me.castShadow = false;
      me.receiveShadow = true;
      me.renderOrder = 3; // (after the glass)
      me.userData.noMerge = true;
      me.frustumCulled = false;
      scene.add(me);
    }
    const g = me.geometry;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(M, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setIndex(I);
    S.n = out.length;
  }
  function grad() {
    if (test !== null) return test;
    try {
      const w = window.WETTER && window.WETTER.state();
      if (w && w.w && Number.isFinite(w.w.temp)) return w.w.temp;
      return w && w.snowCover > 0.3 ? -3 : 12;
    } catch (e) {
      return 12;
    }
  }
  function schau(sofort) {
    const E = RAUMLICHT.in !== '' && RAUMLICHT.ALL.get(RAUMLICHT.in);
    let art = '',
      k = 0;
    if (E && E.sol) {
      S.grad = grad();
      const warm = (E.lampen ? E.lampen() : []).length ? 1 : 0,
        eis = sst(-1, -7, S.grad) * (1 - 0.85 * warm),
        dunst = sst(6, -1, S.grad) * (0.22 + 0.78 * warm);
      [art, k] = eis > 0.2 ? ['eis', 0.35 + 0.65 * eis] : ['dunst', dunst];
      if (k < 0.05) art = '';
    }
    if (!art) {
      if (S.art) {
        me.visible = false;
        S.art = '';
        S.k = 0;
        fuer = '';
        markDirty();
      }
      return;
    }
    const el = DN.active && DN.state ? DN.state.sunEl : 30,
      vorn = el < 0,
      F = E.rahmen(),
      z = [E.id, E.nr, art, vorn, F.cx.toFixed(2), F.cy.toFixed(2), F.c.toFixed(3), F.s.toFixed(3)].join();
    if (z !== fuer || sofort) {
      fuer = z;
      baue(E, art, vorn);
      markDirty();
    }
    if (Math.abs(k - S.k) > 0.01 || S.art !== art || !me.visible) {
      S.k = k;
      S.art = art;
      me.material.opacity = 0.95 * k;
      me.visible = S.n > 0;
      markDirty();
    }
  }
  let acc = 0;
  KERN.tick(dt => {
    acc += dt;
    if (acc < 1.5) return;
    acc = 0;
    schau();
  }, 'drinnen/scheiben');
  return {
    S,
    schau,
    felder,
    get grad() {
      return test;
    },
    set grad(v) {
      test = v;
    },
  };
})();
window.RAUMSCHEIBEN = RAUMSCHEIBEN;
