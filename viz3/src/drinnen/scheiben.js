// ===================== v25-drinnen: windows in the cold and in the rain – ice flowers, breath on the panes, drops (RAUMSCHEIBEN) =====================
// Falko, 23.12.2026: „Details und Realismus. Detailverliebtheit ist wirklich enorm wichtig.“ In winter one sees it at the windows first how a room is: below
// −1 °C ice flowers grow from the edges of a pane nobody heats behind; light the stove or a lamp and they melt, the pane mists over from below instead,
// drops run down – and on one of them somebody has drawn a heart with a finger. When it rains drops stand on the panes, now and then one runs down, stops,
// goes on. On a fine day there is none of it.
// Of the room that has its light (drinnen/raumlicht.js) every pane gets one face more, on its inner side, all of them one mesh: one draw call in the cold, none
// else. The kind of material that is there already (a picture with see-through edges); by day the sky shines through the ice from behind, in the evening the lamp
// lights it from the front.
//   RAUMSCHEIBEN.S { art: '' | 'eis' | 'dunst' | 'regen', k: how much, n: panes, laeufer: drops on their way }
//   RAUMSCHEIBEN.grad   another temperature (tests), null: the weather's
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
  const S = { art: '', k: 0, n: 0, grad: 0, regen: 0, laeufer: 0 };
  const N = 256;
  let me = null,
    fuer = '', // the room the mesh was made for
    test = null;
  const sst = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // ---------------- the picture, four fields: [0] ice flowers, [1] mist and drops, [2] the same with a heart, [3] rain (its first 28 columns: one drop on
  // its way with its track) ----------------
  const FELD = f => [(f % 2) * N, (f >> 1) * N],
    LAUF = 28;
  function bild() {
    const c = document.createElement('canvas');
    c.width = c.height = 2 * N;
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
      q.rect(...FELD(f), N, N);
      q.clip();
      q.translate(...FELD(f));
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
    // ---- rain: drops of all sizes, each a small lens – dark above, bright below, a spark; a few tracks still wet ----
    q.save();
    q.beginPath();
    q.rect(...FELD(3), N, N);
    q.clip();
    q.translate(...FELD(3));
    const tropfen = (x, y, a, b) => {
      const g = q.createLinearGradient(0, y - b, 0, y + b);
      g.addColorStop(0, 'rgba(70,84,96,.62)');
      g.addColorStop(0.45, 'rgba(150,164,174,.32)');
      g.addColorStop(1, 'rgba(244,249,253,.86)');
      q.fillStyle = g;
      q.beginPath();
      q.ellipse(x, y, a, b, 0, 0, 7);
      q.fill();
      q.fillStyle = 'rgba(255,255,255,.95)';
      q.beginPath();
      q.arc(x - a * 0.3, y - b * 0.35, Math.max(0.45, a * 0.2), 0, 7);
      q.fill();
    };
    for (let i = 0; i < 9; i++) {
      let x = LAUF + 8 + r() * (N - LAUF - 12),
        y = r() * 60;
      const ende = y + 60 + r() * 150;
      while (y < ende) {
        q.fillStyle = 'rgba(214,224,232,.13)';
        q.fillRect(x - 1.3, y, 2.6, 2);
        if (r() < 0.05) tropfen(x + (r() - 0.5) * 2, y, 0.7, 0.8);
        y += 1.6;
        x += (r() - 0.5) * 0.8;
      }
    }
    // (two millimetres a pixel: drops of two to ten millimetres, most of them small)
    for (let i = 0; i < 480; i++) {
      const a = 0.6 + 2 * Math.pow(r(), 2.6);
      tropfen(LAUF + 5 + r() * (N - LAUF - 9), 3 + r() * (N - 6), a, a * (1.05 + 0.35 * r()));
    }
    {
      const g = q.createLinearGradient(0, 8, 0, 236);
      g.addColorStop(0, 'rgba(222,232,240,0)');
      g.addColorStop(1, 'rgba(222,232,240,.34)');
      q.fillStyle = g;
      q.fillRect(9, 8, 8, 230);
      tropfen(13, 240, 7.5, 11);
    }
    q.restore();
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
  // rain has one size of drop, however large the pane: a large one is laid out in fields of half a metre at most
  const teile = L =>
    L.flatMap(q => {
      if (q.T.length !== 6) return [q];
      const [A, B, , D] = q.V.map(v => v[0]),
        a = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.5)),
        b = Math.max(1, Math.ceil(q.hoch / 0.5)),
        P = (u, v) => A.map((w, i) => w + (B[i] - w) * u + (D[i] - w) * v);
      return Array.from({ length: a * b }, (_, i) => {
        const x = i % a,
          y = (i / a) | 0;
        return {
          ...q,
          V: [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ].map(([u, v]) => [P((x + u) / a, (y + v) / b), u, v]),
        };
      });
    });
  function baue(E, art, vorn) {
    const { out: ganz, F } = felder(E),
      out = art === 'regen' ? teile(ganz) : ganz,
      nv = out.reduce((s, q) => s + q.V.length, 0),
      P = new Float32Array(nv * 3),
      M = new Float32Array(nv * 3),
      U = new Float32Array(nv * 2),
      I = [];
    let v0 = 0;
    // one pane a room carries the heart: one that is neither tiny nor a shop window, at the height of a hand
    const herz = art === 'dunst' ? out.findIndex(q => q.hoch > 0.4 && q.unten < 1.75) : -1;
    out.forEach((q, i) => {
      const f = art === 'eis' ? 0 : art === 'regen' ? 3 : i === herz ? 2 : 1,
        // (rain: beside the one that runs)
        ab = f === 3 ? LAUF / N + 0.01 : 0.004,
        sp = f !== 2 && i % 2, // (every second one the other way round)
        d = vorn ? 1 : -1;
      q.V.forEach(([p, u, v], k) => {
        P.set([F.cx + p[0] * F.c - p[1] * F.s, p[2] + (F.z || 0), -(F.cy + p[0] * F.s + p[1] * F.c)], (v0 + k) * 3);
        M.set([d * (q.n[0] * F.c - q.n[1] * F.s), 0, -d * (q.n[0] * F.s + q.n[1] * F.c)], (v0 + k) * 3);
        U.set(
          [((f % 2) + ab + (0.996 - ab) * (sp ? 1 - u : u)) / 2, (1 - (f >> 1) + 0.004 + 0.992 * v) / 2],
          (v0 + k) * 2
        );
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
    S.n = ganz.length;
    SCHEIBEN = art === 'regen' ? { L: ganz.filter(q => q.T.length === 6), F, vorn } : null;
  }
  // ---------------- the drops that run: down the panes, each with halts of its own; only while one is in the room ----------------
  let SCHEIBEN = null,
    lauf = null,
    zeit = 0;
  const NL = 72,
    Z = (
      s => () =>
        ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    )(6007),
    ZL = Array.from({ length: NL }, () => Array.from({ length: 6 }, Z));
  // drop i on a pane of that height at that time: { unten, oben: its track (m above the pane's lower edge), u: where across, breit }
  function tropf(i, hoch, zeit) {
    const [a, b, c, e, f, h] = ZL[i],
      lang = 0.05 + 0.09 * c,
      weg = hoch + lang,
      // on its way it halts: the time runs in steps with soft edges
      t = zeit * (0.05 + 0.1 * e) + f * 50,
      s = (Math.floor(t) + Math.pow(t - Math.floor(t), 5)) * (0.12 + 0.2 * h) + a * 9,
      z = hoch - (s % weg);
    return {
      unten: Math.max(0, z),
      oben: Math.min(hoch, z + lang),
      // (every time it comes back it is another one)
      u: 0.04 + 0.92 * ((a * 7.3 + Math.floor(s / weg) * 0.37) % 1) + 0.006 * Math.sin(z * 34 + a * 40),
      breit: 0.0034 + 0.0026 * b,
    };
  }
  function laufen(dt) {
    const an = SCHEIBEN && SCHEIBEN.L.length && RAUMLICHT.auge();
    if (!an) {
      if (lauf && lauf.visible) lauf.visible = false;
      S.laeufer = 0;
      return;
    }
    if (!lauf) {
      const g = new THREE.BufferGeometry(),
        I = [];
      for (const [k, w] of [
        ['position', 3],
        ['normal', 3],
        ['uv', 2],
      ])
        g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(NL * 4 * w), w));
      for (let i = 0; i < NL; i++) {
        // (both ways round: a pane may look either way)
        I.push(...[0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2].map(k => i * 4 + k));
        for (const [k, u, v] of [
          [0, 0, 0],
          [1, 1, 0],
          [2, 1, 1],
          [3, 0, 1],
        ])
          g.attributes.uv.setXY(i * 4 + k, (1 + (0.6 + u * (LAUF - 3)) / N) / 2, (0.008 + 0.97 * v) / 2);
      }
      g.setIndex(I);
      lauf = new THREE.Mesh(g, me.material);
      lauf.name = 'raum-regen';
      lauf.castShadow = false;
      lauf.receiveShadow = true;
      lauf.renderOrder = 4;
      lauf.frustumCulled = false;
      lauf.userData.noMerge = true;
      scene.add(lauf);
    }
    zeit += Math.min(0.1, dt);
    const { L, F, vorn } = SCHEIBEN,
      p = lauf.geometry.attributes.position,
      m = lauf.geometry.attributes.normal,
      n = Math.min(NL, L.length * 7),
      d = vorn ? 1 : -1;
    for (let i = 0; i < NL; i++) {
      const q = L[i % L.length];
      if (i >= n) {
        for (let k = 0; k < 4; k++) p.setXYZ(i * 4 + k, 0, -50, 0);
        continue;
      }
      const [A, B, , D] = q.V.map(v => v[0]),
        { unten, oben, u, breit } = tropf(i, q.hoch, zeit),
        r = [B[0] - A[0], B[1] - A[1]],
        l = Math.hypot(...r) || 1;
      for (let k = 0; k < 4; k++) {
        const w = u * l + (k === 1 || k === 2 ? breit : -breit),
          z = A[2] + (D[2] > A[2] ? 1 : -1) * (k > 1 ? oben : unten),
          x = A[0] + (r[0] / l) * w + q.n[0] * 0.002,
          y = A[1] + (r[1] / l) * w + q.n[1] * 0.002;
        p.setXYZ(i * 4 + k, F.cx + x * F.c - y * F.s, z + (F.z || 0), -(F.cy + x * F.s + y * F.c));
        m.setXYZ(i * 4 + k, d * (q.n[0] * F.c - q.n[1] * F.s), 0, -d * (q.n[0] * F.s + q.n[1] * F.c));
      }
    }
    p.needsUpdate = m.needsUpdate = true;
    lauf.visible = true;
    S.laeufer = n;
    markDirty();
  }
  function grad() {
    if (test !== null) return test;
    try {
      const w = window.WETTER && window.WETTER.state();
      S.regen = (w && w.cur && w.cur.rain) || 0;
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
      [art, k] =
        eis > 0.2
          ? ['eis', 0.35 + 0.65 * eis]
          : S.regen > 0.04 && !E.trocken
            ? ['regen', Math.min(1, 0.55 + S.regen)]
            : ['dunst', dunst];
      if (k < 0.05) art = '';
    }
    if (!art) {
      if (S.art) {
        me.visible = false;
        S.art = '';
        S.k = 0;
        fuer = '';
        SCHEIBEN = null;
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
    if (acc >= 1.5) {
      acc = 0;
      schau();
    }
    if (SCHEIBEN || S.laeufer) laufen(dt);
  }, 'drinnen/scheiben');
  return {
    S,
    schau,
    felder,
    teile,
    tropf,
    get grad() {
      return test;
    },
    set grad(v) {
      test = v;
    },
  };
})();
window.RAUMSCHEIBEN = RAUMSCHEIBEN;
