// ===================== natur-haeuser: a lit room in the evening without a light (HSCHEIN) =====================
// Falko, 23.12.2026: „… stimmungsvolle Kerzen, stimmungsvolle Lichter, alles was sozusagen gemütlich macht“. The garden has one point light to lend (it
// goes to the lamp of the room one stands in, gg/gg_nutzen.js); a wagon whose window glows over the meadow has to do without. So the light of a house's
// own lamps and candles (B.licht: { c, k, r } in the building's frame) is worked out once per house, at dusk: every inside face – boards, beds, books –
// gets at its corners what reaches it (how far, at which slant, what stands before it), and that is laid over the picture as a factor: what is there
// already – the wood, the cloth, by the little light of the night – times one plus the lamp's light. One draw call per house, a plain material with
// corner colours; by day it is not drawn at all. B.lichtRaum: { box: [x0, x1, y0, y1, z0, z1] }, { rund: [x, y, r, z0, z1] } or, for a barrel that lies
// along y, { tonne: [x, z, r, y0, y1] } – inside it a lamp in
// the room counts, outside it those outside.
// By day the same faces get what comes in through the windows (every pane a patch of sky: how big it is, how far, at which slant), and what the room
// throws back: a second heap of corner colours over the same triangles, drawn only for who is near. B.tag: { mehr: [{ c, n, a, t }] – an open front,
// tuch: { material: how much its cloth glows by day }, grund: what the room has anyway } – all optional.
// Both are worked out together, a few milliseconds a frame, so that nothing jerks when it gets dark or one walks up to a house.
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { warmUp } from '../render/render.js';
import { sun } from '../garden/env.js';
import { DN } from '../time/daynight.js';
import { GB3D } from './gb_3d.js';
export const HSCHEIN = (() => {
  const S = { n: 0, ms: 0, tris: 0, nacht: 0 },
    TAU = Math.PI * 2;
  const ALL = new Map(); // id → { group, B, mesh }
  const FERN = 34; // from here on the small things indoors are left out (metres)
  const KANTE = 0.3; // no edge of a lit triangle longer than this
  const NAH = 17; // by day the light from the windows is drawn for who is nearer than this (metres)
  const SCHEIBE = 7; // milliseconds of work in one frame
  const AUS = new Set([
    'glas',
    'leucht',
    'papierwand',
    'glut',
    'dach_glas',
    'pflanze',
    'heckelaub',
    'eichenlaub',
    'maschen',
  ]);
  // cloth lets a part of the light through: a tent glows from inside
  const DURCH = { tuch_natur: 0.3, tuch_sand: 0.22, tuch_oliv: 0.14 };
  // the skin of a roof looks at the sky: the lanterns under the eaves do not reach it
  const DACH = new Set(['dach_blech', 'dach_well', 'dach_schindel', 'dach_pappe', 'holzschindel', 'gel_rasen', 'reet']);
  // what lets the day in, and how much of it
  const HELL = { glas: 1, dach_glas: 1, papierwand: 0.55 };
  let MIT = null,
    OHNE = null,
    TAG = null;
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
    TAG = m(); // the day through the windows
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
  const punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // a corner and the way it looks as one number (steps of 1/f metre, a tenth of a turn; good for ten metres round the middle)
  const schluessel = (p, n, f, g, s) =>
    ((((((Math.round(p[0] * f) + 2048) * 4096 + Math.round(p[1] * f) + 2048) * 4096 + Math.round(p[2] * f) + 2048) * 9 +
      Math.round(n[0] * g) +
      4) *
      9 +
      Math.round(n[1] * g) +
      4) *
      9 +
      Math.round(n[2] * g) +
      4) *
      2 +
    s;
  // the panes of a house: where each is, how big, which way it looks into the room; the doors' panes with the leaves shut
  function fenster(B) {
    const R = B.lichtRaum,
      M = !R
        ? [0, 0, 1.2]
        : R.rund
          ? [R.rund[0], R.rund[1], (R.rund[3] + R.rund[4]) / 2]
          : R.tonne
            ? [R.tonne[0], (R.tonne[3] + R.tonne[4]) / 2, R.tonne[1]]
            : [0, 2, 4].map(k => (R.box[k] + R.box[k + 1]) / 2),
      out = ((B.tag && B.tag.mehr) || []).slice();
    const nimm = (p, wo) => {
      if (!HELL[p.m]) return;
      const g = GB3D.geoOf(p),
        P = g.attributes.position.array,
        T = [];
      let gr = null;
      for (let i = 0; i < P.length; i += 9) {
        const A = [0, 3, 6].map(k => wo([P[i + k], -P[i + k + 2], P[i + k + 1]])),
          u = [0, 1, 2].map(k => A[1][k] - A[0][k]),
          v = [0, 1, 2].map(k => A[2][k] - A[0][k]),
          n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
          e = { n, l: Math.hypot(...n) / 2, c: [0, 1, 2].map(k => (A[0][k] + A[1][k] + A[2][k]) / 3) };
        T.push(e);
        if (!gr || e.l > gr.l) gr = e;
      }
      g.dispose();
      // (one of its two sides)
      let a = 0;
      const N = [0, 0, 0],
        c = [0, 0, 0];
      for (const e of T)
        if (punkt(e.n, gr.n) > 0) {
          a += e.l;
          for (let k = 0; k < 3; k++) {
            N[k] += e.n[k] / 2;
            c[k] += e.c[k] * e.l;
          }
        }
      const f = Math.hypot(...N);
      if (f < 0.01) return;
      for (let k = 0; k < 3; k++) c[k] /= a;
      const sg =
        punkt(
          N,
          M.map((v, k) => v - c[k])
        ) < 0
          ? -1
          : 1;
      out.push({ c, n: N.map(v => (sg * v) / f), a: f, t: HELL[p.m] });
    };
    for (const p of B.parts) nimm(p, v => v);
    for (const d of B.doors) {
      const s = d.dir < 0 ? -1 : 1,
        k = d.schiebt && d.offen ? d.schiebt : 0;
      for (const p of d.teile || []) nimm(p, v => [d.x + s * v[0] + k, d.y + s * v[1], d.z0 + v[2]]);
    }
    return out;
  }
  // the faces of the rooms and round the lamps, cut small, each corner with the light it gets in the evening and by day: worked out in small bites
  function* rechne(B) {
    const R = B.lichtRaum || null,
      F = fenster(B),
      flaeche = !R
        ? 40
        : R.rund
          ? TAU * R.rund[2] * (R.rund[2] + R.rund[4] - R.rund[3])
          : R.tonne
            ? TAU * R.tonne[2] * (R.tonne[2] + R.tonne[4] - R.tonne[3])
            : 2 *
              ((R.box[1] - R.box[0]) * (R.box[3] - R.box[2]) +
                (R.box[1] - R.box[0]) * (R.box[5] - R.box[4]) +
                (R.box[3] - R.box[2]) * (R.box[5] - R.box[4])),
      TG = B.tag || {},
      // what floor and walls throw back into every corner
      grund = TG.grund ?? Math.min(0.24, 0.05 + (1.7 * F.reduce((q, w) => q + w.a * w.t, 0)) / flaeche),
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
      col = [],
      tag = [],
      // v25-drinnen: what the lanterns light outside, apart: the room's own part steps back while drinnen/raumlicht.js lights the room
      posA = [],
      colA = [];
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
    // a lantern outside does not shine through the house: is the room between it and the place?
    const vorbei = (p, l) => {
      if (!R) return 1;
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        if (drin(R, p[0] + (l[0] - p[0]) * t, p[1] + (l[1] - p[1]) * t, p[2] + (l[2] - p[2]) * t, -0.06)) return 0;
      }
      return 1;
    };
    // every corner is asked once (neighbouring triangles share most of them)
    const WEISS = new Map();
    const licht = (p, n, L) => {
      const k = schluessel(p, n, 200, 4, L === IN ? 1 : 0);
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
        if (c > -0.1)
          e +=
            ((l.k * Math.max(0, (c + 0.12) / 1.12)) / (d2 + 0.045)) *
            aus *
            frei(p, l.c) *
            (L === IN ? 1 : vorbei(p, l.c));
        if (L === IN) e += l.k * 0.085 * aus;
      }
      // (close to a flame the eye gives way: bright, never blank white)
      e /= 1 + 0.22 * e;
      WEISS.set(k, e);
      return e;
    };
    const TAGE = new Map();
    const tageslicht = (p, n) => {
      const k = schluessel(p, n, 100, 3, 0);
      let e = TAGE.get(k);
      if (e !== undefined) return e;
      e = grund * (1 + 0.25 * n[2]); // (what looks up gets a little more of it)
      for (const w of F) {
        const dx = w.c[0] - p[0],
          dy = w.c[1] - p[1],
          dz = w.c[2] - p[2],
          d2 = dx * dx + dy * dy + dz * dz,
          d = Math.sqrt(d2) || 1e-3,
          c = (dx * n[0] + dy * n[1] + dz * n[2]) / d,
          q = -(dx * w.n[0] + dy * w.n[1] + dz * w.n[2]) / d;
        if (q <= 0 || c < -0.1) continue;
        const f = (w.t * w.a * q * (c + 0.1)) / (1.1 * (Math.PI * d2 + w.a));
        if (f > 0.004) e += f * frei(p, w.c);
      }
      TAGE.set(k, e);
      return e;
    };
    const setze = (A, n, L, durch, tuch) => {
      // A: three corners; halved at the longest edge until it is short – more finely near a lamp only by this one measure
      const kante = (i, j) => (A[i][0] - A[j][0]) ** 2 + (A[i][1] - A[j][1]) ** 2 + (A[i][2] - A[j][2]) ** 2,
        l = [kante(0, 1), kante(1, 2), kante(2, 0)],
        m = l[0] >= l[1] && l[0] >= l[2] ? 0 : l[1] >= l[2] ? 1 : 2;
      if (l[m] > KANTE * KANTE && pos.length < 900000) {
        const a = A[m],
          b = A[(m + 1) % 3],
          c = A[(m + 2) % 3],
          h = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        setze([a, h, c], n, L, durch, tuch);
        setze([h, b, c], n, L, durch, tuch);
        return;
      }
      const e = A.map(p => licht(p, n, L));
      if (durch) A.forEach((p, i) => (e[i] += durch * licht(p, [-n[0], -n[1], -n[2]], IN)));
      // tuch: null outside; inside what the cloth itself lets shine by day
      const g = tuch === null ? null : A.map(p => tageslicht(p, n) + tuch);
      if (!g && e[0] + e[1] + e[2] < 0.02) return;
      for (let i = 0; i < 3; i++) {
        (g ? pos : posA).push(A[i][0], A[i][2], -A[i][1]);
        // warm: a flame's red goes farther than its blue
        (g ? col : colA).push(e[i], e[i] * 0.56 + e[i] * e[i] * 0.004, e[i] * 0.2);
        if (!g) continue;
        const h = g ? g[i] / (1 + 0.8 * g[i]) : 0;
        tag.push(h, h * 0.97, h * 0.9);
      }
    };
    for (const p of B.parts) {
      if (AUS.has(p.m) || p.t === 'plane' || p.t === 'huelle') continue;
      yield;
      const g = GB3D.geoOf(p),
        P = g.attributes.position.array,
        N = g.attributes.normal.array;
      for (let i = 0; i < P.length; i += 9) {
        if (i % 360 === 351) yield;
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
        if (!innen && !durch && (DACH.has(p.m) || !nah(L))) continue;
        setze(A, n, L, durch, innen ? (TG.tuch && TG.tuch[p.m]) || 0 : null);
      }
      g.dispose();
    }
    // two heaps of colours over the same corners
    const ort = new THREE.BufferAttribute(new Float32Array(pos), 3),
      ortA = new THREE.BufferAttribute(new Float32Array(posA), 3);
    return [
      [ort, col],
      [ort, tag],
      [ortA, colA],
    ].map(([q, c]) => {
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', q);
      G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3));
      G.computeBoundingSphere();
      return G;
    });
  }
  // both meshes of a house, out of sight until their hour
  function haenge(E, [nacht, tag, aussen]) {
    const neu = (g, m, name) => {
      const q = new THREE.Mesh(g, m);
      q.name = name;
      q.castShadow = q.receiveShadow = false;
      q.renderOrder = 1;
      q.raycast = () => {};
      q.userData.noMerge = true;
      q.visible = false;
      E.group.add(q);
      q.updateMatrixWorld(true);
      return q;
    };
    E.mesh = neu(nacht, OHNE, 'haus-schein');
    E.tag = neu(tag, TAG, 'haus-tag');
    E.aussen = neu(aussen, OHNE, 'haus-schein-aussen');
    S.tris = nacht.attributes.position.count / 3;
  }
  // liste: the materials of the group's meshes in their order (gb_3d.js) – what is small and indoors is not drawn from afar
  function an(group, B, id, liste = []) {
    if (!B.licht || !B.licht.length) return;
    ALL.set(id, {
      group,
      B,
      mesh: null,
      tag: null,
      job: null,
      ms: 0,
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
        if (E.tag) E.tag.geometry.dispose();
        if (E.aussen) E.aussen.geometry.dispose();
        ALL.delete(id);
      }
    S.n = ALL.size;
  }
  let acc = 0,
    letzte = -1,
    uhr = 0;
  // one house at a time: its light is worked out when someone comes near, or when it gets dark and someone could see it
  KERN.tick(dt => {
    if (!ALL.size) return;
    uhr += dt;
    for (const E of ALL.values()) {
      if (!E.job) continue;
      const t0 = performance.now();
      let q;
      do q = E.job.next();
      while (!q.done && performance.now() - t0 < SCHEIBE);
      E.ms += performance.now() - t0;
      if (q.done) {
        E.job = null;
        haenge(E, q.value);
        S.ms = +E.ms.toFixed(1);
        letzte = -1;
      }
      break;
    }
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
      hell = Math.max(0, 1 - d / 0.55), // the day, until dusk
      an_ = d > 0.02,
      neu = Math.abs(d - letzte) > 0.01;
    S.nacht = d;
    const weit = E => (o ? Math.hypot(o[0] - E.group.position.x, o[1] + E.group.position.z) : 0);
    if (![...ALL.values()].some(E => E.job))
      for (const E of ALL.values())
        if (!E.mesh && E.group.visible && weit(E) < (an_ ? 140 : NAH + 8)) {
          E.job = rechne(E.B);
          break;
        }
    if (!MIT) {
      stoffe();
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9), 3));
      warmUp(new THREE.Mesh(g, OHNE));
    }
    let da = false; // is any house's light on now
    for (const [id, E] of ALL) {
      if (!E.mesh) continue;
      const raum = !!window.RAUMLICHT && window.RAUMLICHT.in === id, // v25-drinnen: the room has its own light now
        nachts = an_ && !raum,
        tags = hell > 0 && weit(E) < NAH && !raum,
        aussen = an_ && E.aussen.geometry.attributes.position.count > 0; // (a house without lanterns: else every look in the evening drew a new picture)
      if (E.mesh.visible !== nachts || E.tag.visible !== tags || E.aussen.visible !== aussen) markDirty();
      E.mesh.visible = nachts;
      E.tag.visible = tags;
      E.aussen.visible = aussen;
      da = da || an_ || tags;
    }
    if (!da && !neu) return;
    letzte = d;
    // the flames breathe: slowly, never a flicker that disturbs
    const f = 1 + 0.035 * Math.sin(uhr * 5.1) + 0.03 * Math.sin(uhr * 8.7 + 1.3) + 0.02 * Math.sin(uhr * 13.9);
    const L = GB3D.mat('leucht', {});
    if (L && L.emissive) L.emissiveIntensity = 0.12 + 2.5 * d * (0.94 + 0.06 * f);
    // a screen of paper with a lamp behind it shines as a whole
    const W = GB3D.mat('papierwand', {});
    // … and by day, white, with the garden behind it
    if (W && W.emissive) {
      W.emissive.setRGB(1, 0.43 + 0.54 * hell, 0.13 + 0.77 * hell);
      W.emissiveIntensity = 0.2 * hell + 0.62 * d * f;
    }
    const k = 6.5 * d * f;
    OHNE.color.setRGB(k, k, k);
    MIT.color.setRGB(k * 0.34, k * 0.34, k * 0.34);
    TAG.color.setScalar(15 * hell);
    const cur = window.GARTEN && window.GARTEN.S ? window.GARTEN.S.cur : null;
    for (const [id, E] of ALL) {
      if (!E.mesh) continue;
      const m = cur && typeof cur.key === 'string' && cur.key.startsWith('gginnen:' + id + ':') ? MIT : OHNE;
      if (E.mesh.material !== m) E.mesh.material = m;
    }
  }, 'gbau/gb_haus_schein');
  return { S, ALL, an, weg, rechne, fenster, dunkel };
})();
window.HSCHEIN = HSCHEIN;
