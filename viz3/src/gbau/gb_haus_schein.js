// ===================== natur-haeuser: a lit room in the evening without a light (HSCHEIN) =====================
// Falko, 23.12.2026: „… stimmungsvolle Kerzen, stimmungsvolle Lichter, alles was sozusagen gemütlich macht“. The garden has one point light to lend (it
// goes to the lamp of the room one stands in, gg/gg_nutzen.js); a wagon whose window glows over the meadow has to do without. So the light of a house's
// own lamps and candles (B.licht: { c, k, r } in the building's frame) is worked out once per house, at dusk: every inside face – boards, beds, books –
// gets at its corners what reaches it (how far, at which slant, what stands before it), and that is laid over the picture as a factor: what is there
// already – the wood, the cloth, by the little light of the night – times one plus the lamp's light. One draw call per house, a plain material with
// corner colours; by day it is not drawn at all. B.lichtRaum: { box: [x0, x1, y0, y1, z0, z1] }, { rund: [x, y, r, z0, z1] } or, for a barrel that lies
// along y, { tonne: [x, z, r, y0, y1] } – inside it a lamp in
// the room counts, outside it those outside.
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { warmUp } from '../render/render.js';
import { sun } from '../garden/env.js';
import { DN } from '../time/daynight.js';
import { GB3D } from './gb_3d.js';
export const HSCHEIN = (() => {
  const S = { n: 0, ms: 0, tris: 0, nacht: 0 };
  const ALL = new Map(); // id → { group, B, mesh }
  const FERN = 34; // from here on the small things indoors are left out (metres)
  const KANTE = 0.3; // no edge of a lit triangle longer than this
  const AUS = new Set(['glas', 'leucht', 'papierwand', 'glut', 'dach_glas', 'pflanze', 'heckelaub', 'maschen']);
  // cloth lets a part of the light through: a tent glows from inside
  const DURCH = { tuch_natur: 0.3, tuch_sand: 0.22, tuch_oliv: 0.14 };
  let MIT = null,
    OHNE = null;
  function stoffe() {
    if (MIT) return;
    const m = () =>
      new THREE.MeshBasicMaterial({
        name: 'haus-schein',
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.DstColorFactor,
        blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
      });
    MIT = m(); // the house the garden's light is in now: it does most of the work there
    OHNE = m();
  }
  // how dark it is: 0 by day … 1 at night
  function dunkel() {
    const s = DN.active && DN.state;
    if (s && Number.isFinite(s.night)) return Math.min(1, Math.max(0, s.night));
    return sun.visible ? Math.min(1, Math.max(0, 1 - sun.intensity / 1.2)) : 1;
  }
  const drin = (R, x, y, z, e = 0.02) => {
    if (!R) return true;
    if (R.rund)
      return Math.hypot(x - R.rund[0], y - R.rund[1]) < R.rund[2] + e && z > R.rund[3] - e && z < R.rund[4] + e;
    if (R.tonne)
      return Math.hypot(x - R.tonne[0], z - R.tonne[1]) < R.tonne[2] + e && y > R.tonne[3] - e && y < R.tonne[4] + e;
    const b = R.box;
    return x > b[0] - e && x < b[1] + e && y > b[2] - e && y < b[3] + e && z > b[4] - e && z < b[5] + e;
  };
  // the faces round the lamps, cut small, each corner with the light it gets
  function netz(B) {
    const t0 = performance.now(),
      R = B.lichtRaum || null,
      IN = B.licht.filter(l => drin(R, ...l.c, 0.05)),
      OUT = B.licht.filter(l => !IN.includes(l)),
      // what throws a shade: broad boards and boxes (a table's top, a bed, a bench)
      BL = B.parts
        .filter(p => p.t === 'box' && !AUS.has(p.m))
        .map(p => p.a)
        .filter(
          a =>
            [a[1] - a[0], a[3] - a[2], a[5] - a[4]].filter(v => v > 0.24).length >= 2 &&
            drin(R, (a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2, -0.06)
        ),
      pos = [],
      col = [];
    const frei = (p, l) => {
      // the stretch from the face to the lamp against every box, a finger off both ends
      const d = [l[0] - p[0], l[1] - p[1], l[2] - p[2]];
      for (const a of BL) {
        let t0 = 0.03,
          t1 = 0.93;
        for (let k = 0; k < 3 && t0 < t1; k++) {
          const lo = a[2 * k] + 0.004 - p[k],
            hi = a[2 * k + 1] - 0.004 - p[k];
          if (Math.abs(d[k]) < 1e-6) {
            if (lo > 0 || hi < 0) t0 = 2;
          } else {
            const u = lo / d[k],
              v = hi / d[k];
            t0 = Math.max(t0, Math.min(u, v));
            t1 = Math.min(t1, Math.max(u, v));
          }
        }
        if (t0 < t1) return 0.18;
      }
      return 1;
    };
    // every corner is asked once (neighbouring triangles share most of them)
    const WEISS = new Map();
    const licht = (p, n, L) => {
      const k =
        Math.round(p[0] * 200) +
        ',' +
        Math.round(p[1] * 200) +
        ',' +
        Math.round(p[2] * 200) +
        ',' +
        Math.round(n[0] * 4) +
        Math.round(n[1] * 4) +
        Math.round(n[2] * 4) +
        (L === IN ? 'i' : 'o');
      let e = WEISS.get(k);
      if (e !== undefined) return e;
      e = 0;
      for (const l of L) {
        const dx = l.c[0] - p[0],
          dy = l.c[1] - p[1],
          dz = l.c[2] - p[2],
          d2 = dx * dx + dy * dy + dz * dz,
          d = Math.sqrt(d2);
        if (d > l.r) continue;
        const c = (dx * n[0] + dy * n[1] + dz * n[2]) / (d || 1),
          aus = (1 - d / l.r) ** 1.4;
        // straight on, a little round the corner, and what the room throws back
        if (c > -0.1) e += ((l.k * Math.max(0, (c + 0.12) / 1.12)) / (d2 + 0.045)) * aus * frei(p, l.c);
        if (L === IN) e += l.k * 0.085 * aus;
      }
      WEISS.set(k, e);
      return e;
    };
    const setze = (A, n, L, durch) => {
      // A: three corners; halved at the longest edge until it is short – more finely near a lamp only by this one measure
      const kante = (i, j) => (A[i][0] - A[j][0]) ** 2 + (A[i][1] - A[j][1]) ** 2 + (A[i][2] - A[j][2]) ** 2,
        l = [kante(0, 1), kante(1, 2), kante(2, 0)],
        m = l[0] >= l[1] && l[0] >= l[2] ? 0 : l[1] >= l[2] ? 1 : 2;
      if (l[m] > KANTE * KANTE && pos.length < 900000) {
        const a = A[m],
          b = A[(m + 1) % 3],
          c = A[(m + 2) % 3],
          h = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        setze([a, h, c], n, L, durch);
        setze([h, b, c], n, L, durch);
        return;
      }
      const e = A.map(p => licht(p, n, L));
      if (durch) A.forEach((p, i) => (e[i] += durch * licht(p, [-n[0], -n[1], -n[2]], IN)));
      if (e[0] + e[1] + e[2] < 0.02) return;
      for (let i = 0; i < 3; i++) {
        pos.push(A[i][0], A[i][2], -A[i][1]);
        // warm: a flame's red goes farther than its blue
        col.push(e[i], e[i] * 0.56 + e[i] * e[i] * 0.004, e[i] * 0.2);
      }
    };
    for (const p of B.parts) {
      if (AUS.has(p.m) || p.t === 'plane' || p.t === 'huelle') continue;
      const g = GB3D.geoOf(p),
        P = g.attributes.position.array,
        N = g.attributes.normal.array;
      for (let i = 0; i < P.length; i += 9) {
        const A = [0, 3, 6].map(k => [P[i + k], -P[i + k + 2], P[i + k + 1]]),
          x = (A[0][0] + A[1][0] + A[2][0]) / 3,
          y = (A[0][1] + A[1][1] + A[2][1]) / 3,
          z = (A[0][2] + A[1][2] + A[2][2]) / 3,
          n = [
            (N[i] + N[i + 3] + N[i + 6]) / 3,
            -(N[i + 2] + N[i + 5] + N[i + 8]) / 3,
            (N[i + 1] + N[i + 4] + N[i + 7]) / 3,
          ],
          innen = drin(R, x + n[0] * 0.03, y + n[1] * 0.03, z + n[2] * 0.03, 0),
          L = innen ? IN : OUT,
          nah = Q => Q.some(l => Math.hypot(l.c[0] - x, l.c[1] - y, l.c[2] - z) < l.r + 1),
          durch = !innen && DURCH[p.m] && nah(IN) ? DURCH[p.m] : 0;
        if (!durch && !nah(L)) continue;
        setze(A, n, L, durch);
      }
      g.dispose();
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    G.computeBoundingSphere();
    S.ms = +(performance.now() - t0).toFixed(1);
    S.tris = pos.length / 9;
    return G;
  }
  // liste: the materials of the group's meshes in their order (gb_3d.js) – what is small and indoors is not drawn from afar
  function an(group, B, id, liste = []) {
    if (!B.licht || !B.licht.length) return;
    ALL.set(id, {
      group,
      B,
      mesh: null,
      innen: liste.map((e, i) => (e.m === 'bunt' || e.m === 'glanz' ? group.children[i] : null)).filter(Boolean),
      nah: true,
    });
    // (cups and books throw no shadow of the sun: walls and roof keep it off them)
    for (const m of ALL.get(id).innen) m.castShadow = false;
    S.n = ALL.size;
    letzte = -1;
  }
  function weg(group) {
    for (const [id, E] of ALL)
      if (E.group === group) {
        if (E.mesh) E.mesh.geometry.dispose();
        ALL.delete(id);
      }
    S.n = ALL.size;
  }
  let acc = 0,
    letzte = -1,
    uhr = 0;
  // one house a turn: its light is worked out when it gets dark and someone could see it
  KERN.tick(dt => {
    if (!ALL.size) return;
    uhr += dt;
    acc += dt;
    if (acc < 0.08) return;
    acc = 0;
    const o = KERN.where ? KERN.where() : null;
    if (o)
      for (const E of ALL.values()) {
        const w = Math.hypot(o[0] - E.group.position.x, o[1] + E.group.position.z),
          nah = w < (E.nah ? FERN + 3 : FERN) || cam.position.distanceTo(E.group.position) < FERN;
        if (nah === E.nah) continue;
        E.nah = nah;
        for (const m of E.innen) m.visible = nah;
        markDirty();
      }
    const d = dunkel(),
      an_ = d > 0.02,
      neu = Math.abs(d - letzte) > 0.01;
    S.nacht = d;
    if (!an_ && !neu) return;
    if (an_ && !MIT) {
      stoffe();
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9), 3));
      warmUp(new THREE.Mesh(g, OHNE));
    }
    letzte = d;
    // the flames breathe: slowly, never a flicker that disturbs
    const f = 1 + 0.035 * Math.sin(uhr * 5.1) + 0.03 * Math.sin(uhr * 8.7 + 1.3) + 0.02 * Math.sin(uhr * 13.9);
    const L = GB3D.mat('leucht', {});
    if (L && L.emissive) L.emissiveIntensity = 0.12 + 2.5 * d * (0.94 + 0.06 * f);
    // a screen of paper with a lamp behind it shines as a whole
    const W = GB3D.mat('papierwand', {});
    if (W && W.emissive) W.emissiveIntensity = 0.05 + 0.62 * d * f;
    if (MIT) {
      const k = 9 * d * f;
      OHNE.color.setRGB(k, k, k);
      MIT.color.setRGB(k * 0.34, k * 0.34, k * 0.34);
    }
    const cur = window.GARTEN && window.GARTEN.S ? window.GARTEN.S.cur : null;
    let gebaut = false;
    for (const [id, E] of ALL) {
      if (
        !E.mesh &&
        an_ &&
        !gebaut &&
        E.group.visible &&
        (!o || Math.hypot(o[0] - E.group.position.x, o[1] + E.group.position.z) < 140)
      ) {
        gebaut = true;
        E.mesh = new THREE.Mesh(netz(E.B), OHNE);
        E.mesh.name = 'haus-schein';
        E.mesh.castShadow = E.mesh.receiveShadow = false;
        E.mesh.renderOrder = 1;
        E.mesh.raycast = () => {};
        E.mesh.userData.noMerge = true;
        E.group.add(E.mesh);
        E.mesh.updateMatrixWorld(true);
        markDirty();
      }
      if (!E.mesh) continue;
      E.mesh.visible = an_;
      const m = cur && typeof cur.key === 'string' && cur.key.startsWith('gginnen:' + id + ':') ? MIT : OHNE;
      if (E.mesh.material !== m) E.mesh.material = m;
    }
  }, 'gbau/gb_haus_schein');
  return { S, ALL, an, weg, netz, dunkel };
})();
window.HSCHEIN = HSCHEIN;
