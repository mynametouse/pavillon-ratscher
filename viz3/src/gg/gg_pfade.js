// ===================== natur-pfade 2: one sees where one walks (GGPFADE) =====================
// Falko, 22.12.2026: „Pfade entstehen beim Gehen – wo du oft läufst, wird das Gras dünner.“ The grid of gg_pfade_rein.js follows Falko's figure and the
// neighbours over the garden's grass, forgets with the game's days, is kept in the browser (pav-pfade-v1) and shows itself:
//   · the blades and flowers read it as a texture (one hook, bewuchs/bw_halm.js bwTritt): bent for a minute, then lower, paler, thinner, gone; dew swept off
//   · the ground: a soft tint (straw, then earth) over the lawn – that is what the plan and the Vogelblick see from afar
//   · trodden earth with its grain where little grass is left (the scan the ways use too): its edge frays grain by grain; a few stones in it;
//     dark and glossy after rain, pale in a dry summer
//   · single footprints in snow and in wet earth
// Written at most once a second and only where somebody went; standing still nothing is written. The picture costs up to four draw calls.
//   GGPFADE.tritt(x0, y0, x1, y1, o)   somebody goes from … to … (site metres; steps of up to 3 m) – helpers, guests, animals call this themselves
//   GGPFADE.gehe(P, mal, o)            … along a line, so many times (tests, trying out)
//   GGPFADE.linien(o)                  the trodden lines in site metres (gg_pfade_rein.js linien)
//   GGPFADE.neu()                      the meadow begins afresh (.zurueck() takes that back)
//   GGPFADE.schau(G | null)            shows another grid instead of the real one (gg_pfade_plan.js: what a summer of walking would do)
//   GGPFADE.S                          state, counts, milliseconds (tests)
import * as THREE from 'three';
import { BASE, QS, scene, V } from '../core/head.js';
import { SAVE } from '../core/save.js';
import { KERN } from '../core/kern.js';
import { ANISO, markDirty, patchSV, plain, TXL } from '../core/assets.js';
import { LAGE } from '../core/gartenrahmen.js';
import { STREAM } from '../garden/stream_geo.js';
import { NOPATH } from '../garden/env.js';
import { footHideApply, gravelMask, GRASS, inPoly } from '../garden/grass.js';
import { warmUp } from '../render/render.js';
import { floorInfo, P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { WXBODEN } from '../wetter/wx_boden.js';
import { BWHALM } from '../bewuchs/bw_halm.js';
import { GGPFREIN as RN } from './gg_pfade_rein.js';
export const GGPFADE = (() => {
  const S = {
    an: !QS.has('nopfade'),
    schritte: 0,
    bilder: 0,
    ms: 0,
    msMax: 0,
    stuecke: 0,
    tris: 0,
    spuren: 0,
    fehler: '',
    G: null,
    gezeigt: null, // another grid shown instead (schau)
  };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    glatt = (a, b, x) => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    },
    { rausch, h2 } = RN;
  // ---------------- the grid over the garden, in its drawing ----------------
  const G = (() => {
    const L = STREAM.GARTEN.map(q => LAGE.zurueck(q[0], q[1])),
      xs = L.map(q => q[0]),
      ys = L.map(q => q[1]);
    return RN.gitter([Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...ys) - 1, Math.max(...ys) + 1]);
  })();
  S.G = G;
  const feld = () => S.gezeigt || G;
  // the turn of the garden: a direction of the drawing in the model
  const W0 = (LAGE.PHI * Math.PI) / 180,
    CO = Math.cos(W0),
    SI = Math.sin(W0);

  // ---------------- kept between visits ----------------
  const KEY = SAVE.key('pav-pfade-v1', {
    owner: 'Pfade im Garten: wo oft gegangen wird',
    kind: 'json',
    def: null,
    check: v => v === null || (RN.gut(v) && Number.isFinite(v.t)),
  });
  let zeit = CLOCK.t, // the game's minute up to which the grass has grown
    sichT = 0,
    offen = false; // changed since the last writing
  const doyBei = t => {
    const d = new Date((DN.jdOf(t) - 2440587.5) * 864e5);
    return (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1;
  };
  const doy = () => {
    try {
      return doyBei(CLOCK.t);
    } catch (e) {
      return 150;
    }
  };
  function sichere() {
    if (!offen) return;
    offen = false;
    sichT = 0;
    SAVE.set(KEY, Object.assign(RN.sichern(G), { t: Math.round(zeit) }));
  }
  {
    const s = SAVE.get(KEY);
    if (s && RN.laden(G, s)) {
      zeit = Math.min(s.t, CLOCK.t); // what grew back since then: with the first tick
      S.geladen = true;
    }
  }
  if (S.an) window.addEventListener('pagehide', sichere);

  // ---------------- where feet leave a trace: on the garden's grass ----------------
  // what covers the grass today (buildings, ways, beds, worn patches of others): nothing is counted and nothing shown there
  let deck = [],
    deckT = 0;
  const bedeckt = (x, y) => {
    for (const q of deck)
      if (x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1 && GRASS.imFleck(q.r, x, y, 0.05)) return true;
    return false;
  };
  const pavillonDa = (x, y) => {
    const [u, v] = LAGE.zurueck(x, y);
    // today the slab with the old garage, later the pavilion in its bed of gravel
    return NOPATH.value ? u > 0 && u < 4 && v > 0 && v < 4 : u > -1 && u < 6.8 && v > -1 && v < 5;
  };
  const aufGras = (x, y) =>
    inPoly(x, y, STREAM.GARTEN) &&
    !pavillonDa(x, y) &&
    !STREAM.inDitch(x, y, 0.1) &&
    !STREAM.onBridge(x, y) &&
    (NOPATH.value || gravelMask(x, y) < 0.3) &&
    !bedeckt(x, y);

  // ---------------- somebody goes ----------------
  const ST = 4, // the drawn earth is kept in pieces of 4 × 4 m
    warten = new Map(); // piece → passes since it was drawn
  const stueckVon = (u, v) => Math.floor((u - G.x0) / ST) + ',' + Math.floor((v - G.y0) / ST);
  let bildAlt = true, // the texture is behind the grid
    bildT = 0;
  function tritt(x0, y0, x1, y1, o = {}) {
    if (!S.an || !aufGras((x0 + x1) / 2, (y0 + y1) / 2)) return false;
    const a = LAGE.zurueck(x0, y0),
      b = LAGE.zurueck(x1, y1),
      n = o.n ?? 1,
      nass = WXBODEN.S.shown;
    // soft wet ground takes more harm, snow protects what lies under it
    const g = n * (1 + 0.7 * nass) * (1 - 0.8 * WXBODEN.S.snowShown);
    if (!RN.tritt(G, a[0], a[1], b[0], b[1], { n: g, s: o.s, biegt: o.biegt, tau: T.tau > 0.05 ? 1 : 0 })) return false;
    if (g > 0) {
      const k = stueckVon((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      warten.set(k, (warten.get(k) || 0) + g * Math.hypot(b[0] - a[0], b[1] - a[1]));
      offen = true;
    }
    S.schritte++;
    bildAlt = true;
    return true;
  }
  function gehe(L, mal = 1, o = {}) {
    const d = 0.1;
    for (let k = 0; k < mal; k++) {
      // nobody walks the same line twice: a slow sway of a hand's width, and corners are cut a little more each time
      const w = i => [
        L[i][0] + d * (rausch(i * 0.23 + k * 17.3, k * 5.1) - 0.5) * 2,
        L[i][1] + d * (rausch(k * 3.7, i * 0.23 - k * 11.9) - 0.5) * 2,
      ];
      let a = w(0);
      for (let i = 1; i < L.length; i++) {
        const b = w(i);
        tritt(a[0], a[1], b[0], b[1], o);
        a = b;
      }
    }
    alles();
  }

  // ---------------- weather and hour ----------------
  const T = { tau: 0, nass: 0, trocken: 0, schnee: 0, licht: 1, gemalt: '' };
  function wetter() {
    const W = WXBODEN.S,
      d = doy(),
      h = (((CLOCK.t % 1440) + 1440) % 1440) / 60;
    T.nass = W.shown;
    T.schnee = W.snowShown;
    T.licht = W.lightShown;
    T.trocken = Math.max(W.dry || 0, glatt(165, 190, d) * (1 - glatt(238, 262, d)) * (1 - glatt(0, 0.12, W.shown)));
    // dew: from the late night until the sun has dried it, from April to October, on dry clear mornings
    const tau =
      glatt(2.5, 5, h) *
      (1 - glatt(7.8, 9.6, h)) *
      glatt(85, 115, d) *
      (1 - glatt(290, 315, d)) *
      (1 - glatt(0.1, 0.3, W.shown)) *
      (1 - glatt(0, 0.05, W.snowShown + W.frostShown));
    if (tau < 0.01 && T.tau > 0) {
      G.tau.fill(0); // dried: tomorrow it falls anew
      bildAlt = true;
    }
    if (Math.abs(tau - T.tau) > 0.02 || (tau < 0.01 && T.tau > 0)) {
      T.tau = tau < 0.01 ? 0 : tau;
      BWHALM.U.uBwTb.value.w = T.tau;
      markDirty();
    }
  }

  // ---------------- the texture of the blades and the tint of the ground ----------------
  const n = G.nx * G.ny,
    data = new Uint8Array(n * 4),
    ton = new Uint8Array(n * 4);
  for (let z = 0; z < n; z++) data[z * 4 + 1] = data[z * 4 + 2] = 128;
  const tex = new THREE.DataTexture(data, G.nx, G.ny, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  const tonTex = new THREE.DataTexture(ton, G.nx, G.ny, THREE.RGBAFormat, THREE.UnsignedByteType);
  tonTex.magFilter = THREE.LinearFilter;
  tonTex.minFilter = THREE.LinearFilter;
  tonTex.generateMipmaps = false;
  tonTex.colorSpace = THREE.SRGBColorSpace;
  tonTex.anisotropy = ANISO;
  // straw where the grass is thin, earth where it is gone (sRGB)
  const STROH = [122, 114, 62],
    ERDE = [122, 101, 74];
  const O = { mat: null, tint: null, erde: null, eMat: null, stein: null, sohle: null };
  // Trodden earth: the scan of a field soil that the ways use too (extra/natur-wege, CC0), its height in the alpha channel. Where the cover of a point falls,
  // only the higher crumbs stay – the edge frays crumb by crumb, nothing see-through. One small program of its own.
  function erdeMat() {
    const px = new Uint8Array([107, 90, 69, 200]),
      grau = new THREE.DataTexture(px, 1, 1),
      eben = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
    grau.colorSpace = THREE.SRGBColorSpace;
    grau.needsUpdate = eben.needsUpdate = true;
    const m = new THREE.MeshStandardMaterial({
      map: grau,
      normalMap: eben,
      vertexColors: true,
      roughness: 1,
      metalness: 0,
      envMapIntensity: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    m.normalScale.set(0.55, 0.55); // (the scan is a ploughed field: feet have smoothed it)
    m.name = 'pfade-erde';
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <color_fragment>',
        `{ float pfH = clamp( ( diffuseColor.a - 0.35 ) / 0.65, 0.0, 1.0 );   // how high the crumb stands
         float pfR = vColor.a * 1.18 + ( pfH - 1.0 ) * 0.66;
         if ( pfR < 0.0 ) discard;
         diffuseColor.rgb *= vColor.rgb * mix( 0.7, 1.0, smoothstep( 0.0, 0.2, pfR ) );
         diffuseColor.a = 1.0; }`
      );
    };
    m.customProgramCacheKey = () => 'pfaderde';
    patchSV(m);
    for (const [slot, art] of [
      ['map', 'col'],
      ['normalMap', 'nrm'],
    ])
      TXL.load(`${BASE}natur/erde_${art}.webp`, t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        if (slot === 'map') t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = ANISO;
        m[slot] = t;
        markDirty(true);
      });
    return m;
  }
  function mache() {
    if (O.tint) return;
    // (the material of the mower's tint in garden/grass.js: the same program)
    O.mat = patchSV(
      new THREE.MeshStandardMaterial({
        map: tonTex,
        transparent: true,
        depthWrite: false,
        roughness: 0.95,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -3,
      })
    );
    const B = G.nx * G.c,
      H = G.ny * G.c,
      m = new THREE.Mesh(new THREE.PlaneGeometry(B, H), O.mat),
      c = LAGE.nach(G.x0 + B / 2, G.y0 + H / 2);
    m.rotation.set(-Math.PI / 2, 0, W0);
    m.position.copy(V(c[0], c[1], 0.011));
    m.receiveShadow = true;
    m.renderOrder = 1;
    m.name = 'pfade-ton';
    O.tint = m;
    O.eMat = erdeMat();
    const leer = () => {
      const g = new THREE.BufferGeometry();
      for (const [k, d] of [
        ['position', 3],
        ['normal', 3],
        ['uv', 2],
        ['color', 4],
      ])
        g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(d * 3), d));
      g.setIndex([0, 1, 2]);
      return g;
    };
    O.erde = new THREE.Mesh(leer(), O.eMat);
    O.erde.name = 'pfade-erde';
    const st = leer();
    st.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9), 3));
    O.stein = new THREE.Mesh(st, plain({ vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.75 }));
    O.stein.name = 'pfade-steine';
    for (const q of [O.erde, O.stein]) {
      q.receiveShadow = true;
      q.frustumCulled = true;
    }
    for (const q of [O.tint, O.erde, O.stein]) {
      q.castShadow = false;
      q.userData.noMerge = true;
      q.visible = true;
      scene.add(q);
      warmUp(q);
      q.visible = false;
    }
    const U = BWHALM.U,
      [a0, b0] = LAGE.zurueck(0, 0),
      // zurueck(x, y) = (CO·x + SI·y + a0, −SI·x + CO·y + b0)
      bi = 1 / B,
      hi = 1 / H;
    U.tBwT.value = tex;
    U.uBwTr.value.set(CO, SI);
    U.uBwTa.value.set(CO * bi, SI * bi, (a0 - G.x0) * bi, 1);
    U.uBwTb.value.set(-SI * hi, CO * hi, (b0 - G.y0) * hi, T.tau);
  }
  // which cells lie under something (only asked for cells that were trodden)
  let zu = new Uint8Array(n); // 0 not asked, 1 open, 2 covered
  const offenBei = z => {
    if (!zu[z]) {
      const i = z % G.nx,
        [x, y] = LAGE.nach(G.x0 + (i + 0.5) * G.c, G.y0 + (Math.floor(z / G.nx) + 0.5) * G.c);
      zu[z] = aufGras(x, y) ? 1 : 2;
    }
    return zu[z] === 1;
  };
  const zelle = (u, v) =>
    clamp(Math.floor((v - G.y0) / G.c), 0, G.ny - 1) * G.nx + clamp(Math.floor((u - G.x0) / G.c), 0, G.nx - 1);
  function male() {
    const w = feld().w;
    let da = false;
    for (let z = 0; z < n; z++) {
      const o = z * 4,
        t = w[z] > 0.3 && offenBei(z) ? RN.tret(w[z]) : 0;
      data[o] = Math.round(255 * t);
      data[o + 1] = 128 + Math.round(127 * G.bx[z]);
      data[o + 2] = 128 + Math.round(127 * G.by[z]);
      data[o + 3] = Math.round(255 * G.tau[z]);
      const e = glatt(0.24, 0.62, t);
      ton[o] = STROH[0] + (ERDE[0] - STROH[0]) * e;
      ton[o + 1] = STROH[1] + (ERDE[1] - STROH[1]) * e;
      ton[o + 2] = STROH[2] + (ERDE[2] - STROH[2]) * e;
      if (t > 0) {
        // (broken by the tufts that hold out: patches of a foot and single cells, never an even band)
        const i = z % G.nx,
          j = (z - i) / G.nx,
          r = 0.55 * rausch(i * 0.42, j * 0.42 + 9.1) + 0.45 * h2(i, j);
        ton[o + 3] = 255 * clamp(0.46 * glatt(0.02, 0.42, t * (0.4 + 1.2 * r)) + 0.3 * e, 0, 0.9);
      } else ton[o + 3] = 0;
      // the dew lies grey on the lawn; where somebody went it is off, and the green comes out dark
      const ta = T.tau * G.tau[z];
      if (ta > 0.04 && ton[o + 3] < 105 * ta) {
        ton[o] = 38;
        ton[o + 1] = 70;
        ton[o + 2] = 24;
        ton[o + 3] = 105 * ta;
        da = true;
      }
      if (t > 0.04) da = true;
    }
    tex.needsUpdate = true;
    tonTex.needsUpdate = true;
    if (O.tint) O.tint.visible = da && T.schnee < 0.4;
    S.bilder++;
    bildAlt = false;
    markDirty();
  }

  // ---------------- trodden earth, piece by piece ----------------
  const teile = new Map(); // piece → { pos, nor, uv, col, idx, s: { pos, nor, uv, col, idx } }
  const SCH = 0.1; // metres between two points of its net
  function stueck(k) {
    const [ci, cj] = k.split(',').map(Number),
      F = feld(),
      u0 = G.x0 + ci * ST,
      v0 = G.y0 + cj * ST,
      m = Math.round(ST / SCH);
    warten.delete(k);
    // is there anything at all
    let max = 0;
    const i0 = Math.round(ci * (ST / G.c)),
      j0 = Math.round(cj * (ST / G.c)),
      q = ST / G.c;
    for (let j = Math.max(0, j0 - 1); j <= Math.min(G.ny - 1, j0 + q); j++)
      for (let i = Math.max(0, i0 - 1); i <= Math.min(G.nx - 1, i0 + q); i++) max = Math.max(max, F.w[j * G.nx + i]);
    if (RN.tret(max) < 0.34) return teile.delete(k);
    const pos = [],
      nor = [],
      uv = [],
      col = [],
      idx = [],
      nr = new Int32Array((m + 1) * (m + 1)).fill(-1),
      A = new Float32Array((m + 1) * (m + 1)),
      D = new Float32Array((m + 3) * (m + 3));
    for (let j = 0; j < m + 3; j++)
      for (let i = 0; i < m + 3; i++) D[j * (m + 3) + i] = RN.tret(RN.wert(F, u0 + (i - 1) * SCH, v0 + (j - 1) * SCH));
    const tr = (i, j) => D[(j + 1) * (m + 3) + i + 1];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= m; i++) {
        const t = tr(i, j);
        if (t < 0.24) continue;
        const u = u0 + i * SCH,
          v = v0 + j * SCH;
        if (!offenBei(zelle(u, v))) continue; // something lies here now
        // the edge frays: tufts hold out in it, bare spots run ahead of it
        const r = 0.5 * rausch(u * 1.9 + 5.1, v * 1.9 - 8.4) + 0.5 * rausch(u * 6.7 - 2.2, v * 6.7 + 3.3) - 0.5;
        A[j * (m + 1) + i] = glatt(
          0.42,
          1,
          t + r * (0.24 + 0.3 * (1 - glatt(0.45, 0.8, t))) * (1 - glatt(0.84, 0.97, t))
        );
      }
    const punkt = (i, j) => {
      const z = j * (m + 1) + i;
      if (nr[z] >= 0) return nr[z];
      const u = u0 + i * SCH,
        v = v0 + j * SCH,
        [x, y] = LAGE.nach(u, v),
        // a shallow trough: the soil is pressed down in the middle, the light shows it
        nu = (tr(i + 1, j) - tr(i - 1, j)) * 0.32,
        nv = (tr(i, j + 1) - tr(i, j - 1)) * 0.32,
        nx = CO * nu - SI * nv,
        ny = SI * nu + CO * nv,
        l = Math.hypot(nx, ny, 1),
        a = A[z],
        t = tr(i, j),
        // walked firm and pale in the middle, dark and crumbly at the edge; broad patches of its own
        f =
          (0.98 + 0.34 * glatt(0.6, 0.95, t)) *
          (0.86 + 0.3 * rausch(u * 0.7 + 3, v * 0.7 - 6)) *
          (0.94 + 0.14 * rausch(u * 3.3, v * 3.3));
      pos.push(x, KERN.ground(x, y, 0) + 0.012, -y);
      nor.push(nx / l, 1 / l, -ny / l);
      uv.push(x / 1.4, y / 1.4);
      col.push(1.12 * f, 1.36 * f, 1.42 * f, a); // (the scan is a red field soil; the garden's is a grey-brown loam)
      return (nr[z] = pos.length / 3 - 1);
    };
    for (let j = 0; j < m; j++)
      for (let i = 0; i < m; i++) {
        const z = j * (m + 1) + i;
        if (A[z] + A[z + 1] + A[z + m + 1] + A[z + m + 2] < 0.02) continue;
        const a = punkt(i, j),
          b = punkt(i + 1, j),
          c = punkt(i, j + 1),
          d = punkt(i + 1, j + 1);
        if ((i + j) & 1) idx.push(a, b, c, b, d, c);
        else idx.push(a, b, d, a, d, c);
      }
    // a few stones that came up through the soil, more beside the middle than in it
    const s = { pos: [], nor: [], uv: [], col: [], idx: [] };
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) {
        const a = (ci * 16 + i) * 1.31,
          b = (cj * 16 + j) * 1.17,
          u = u0 + ((i + h2(a, b)) * ST) / 16,
          v = v0 + ((j + h2(b, a + 7)) * ST) / 16,
          t = RN.tret(RN.wert(F, u, v));
        if (t < 0.5 || h2(a + 3, b + 9) > 0.62) continue;
        const [x, y] = LAGE.nach(u, v);
        if (!aufGras(x, y)) continue;
        kiesel(s, x, y, KERN.ground(x, y, 0) + 0.014, 0.012 + 0.042 * h2(a + 1, b + 5) ** 2.6, h2(a, b + 2), a * 7 + b);
      }
    // greater plantain: the one plant that likes being trodden on – flat rosettes along the edge of the path
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 9; i++) {
        const a = (ci * 9 + i) * 1.73 + 41,
          b = (cj * 9 + j) * 1.39 - 17,
          u = u0 + ((i + h2(a, b)) * ST) / 9,
          v = v0 + ((j + h2(b, a + 5)) * ST) / 9,
          t = RN.tret(RN.wert(F, u, v));
        if (t < 0.22 || t > 0.7 || h2(a + 9, b + 2) > 0.8) continue;
        const [x, y] = LAGE.nach(u, v);
        if (aufGras(x, y)) wegerich(s, x, y, KERN.ground(x, y, 0) + 0.014, 0.05 + 0.05 * h2(a, b + 8), a * 3 + b);
      }
    teile.set(k, { pos, nor, uv, col, idx, s });
    return true;
  }
  // a stone sunk in to its shoulders, its top rubbed smooth
  function kiesel(s, x, y, z, r, w, k) {
    const c = 0.1 + 0.15 * h2(k, 3.1) ** 1.5,
      warm = 0.012 + 0.03 * h2(k, 8.7),
      q = 0.62 + 0.36 * h2(k, 1.9),
      n0 = s.pos.length / 3,
      E = 7;
    for (const [f, h, ny] of [
      [1, 0, 0.25],
      [0.72, 0.3, 0.85],
    ])
      for (let i = 0; i < E; i++) {
        const g = (i / E) * 6.283 + (h2(k + i, 2.2) - 0.5) * 0.5,
          d = r * f * (0.86 + 0.28 * h2(k + i, 4.4)),
          a = Math.cos(g) * d,
          b = Math.sin(g) * d * q,
          co = Math.cos(w * 6.283),
          si = Math.sin(w * 6.283),
          px = a * co - b * si,
          py = a * si + b * co,
          l = Math.hypot(px, py) || 1,
          e = Math.sqrt(1 - ny * ny);
        s.pos.push(x + px, z + h * r, -(y + py));
        s.nor.push((px / l) * e, ny, (-py / l) * e);
        s.uv.push(px, py);
        s.col.push(c * 1.06 + warm, c + warm * 0.6, c * 0.86);
      }
    s.pos.push(x, z + r * 0.38, -y);
    s.nor.push(0, 1, 0);
    s.uv.push(0, 0);
    s.col.push(c * 1.06 + warm, c * 1.06 + warm * 0.5, c * 1.06);
    for (let i = 0; i < E; i++) {
      const a = n0 + i,
        b = n0 + ((i + 1) % E);
      s.idx.push(a, b, b + E, a, b + E, a + E, a + E, b + E, n0 + 2 * E);
    }
  }
  // six to nine broad leaves lying on the ground, each a little arched, ribbed by its colour, one or two chewed or yellow
  function wegerich(s, x, y, z, r, k) {
    const m = 6 + Math.floor(h2(k, 1.1) * 4),
      w0 = h2(k, 2.7) * 6.283;
    for (let q = 0; q < m; q++) {
      const a = w0 + q * 2.4 + (h2(k + q, 5.3) - 0.5) * 0.4,
        l = r * (0.65 + 0.5 * h2(k + q, 3.9)),
        b = l * (0.3 + 0.08 * h2(k + q, 7.7)),
        co = Math.cos(a),
        si = Math.sin(a),
        welk = h2(k + q, 9.1) > 0.86 ? 1 : 0,
        c = [0.075 + 0.2 * welk, 0.15 + 0.08 * welk, 0.035],
        n0 = s.pos.length / 3;
      // along the leaf: stalk, shoulders, middle, tip – left, rib, right
      for (const [f, h, br] of [
        [0.12, 0.1, 0.12],
        [0.45, 0.24, 0.9],
        [0.75, 0.2, 0.82],
        [1, 0.04, 0.12],
      ])
        for (const sd of [-1, 0, 1]) {
          const px = f * l,
            py = sd * br * b,
            hell = sd ? 1 : 1.35;
          s.pos.push(x + px * co - py * si, z + h * l * (sd ? 1 : 0.82), -(y + px * si + py * co));
          s.nor.push(-0.25 * sd * si, 0.95, -0.25 * sd * co);
          s.uv.push(px, py);
          s.col.push(c[0] * hell, c[1] * hell, c[2] * hell);
        }
      for (let i = 0; i < 3; i++)
        for (const o of [0, 1]) {
          const e = n0 + i * 3 + o;
          s.idx.push(e, e + 4, e + 1, e, e + 3, e + 4);
        }
    }
  }
  function fuege(mesh, L, fk) {
    let nv = 0,
      ni = 0;
    for (const e of L) {
      nv += e.pos.length / 3;
      ni += e.idx.length;
    }
    mesh.visible = ni > 0 && T.schnee < 0.4;
    mesh.userData.voll = ni > 0;
    if (!ni) return 0;
    const g = new THREE.BufferGeometry(),
      A = { position: [3, 'pos'], normal: [3, 'nor'], uv: [2, 'uv'], color: [fk, 'col'] };
    for (const [k, [d, q]] of Object.entries(A)) {
      const a = new Float32Array(nv * d);
      let o = 0;
      for (const e of L) {
        a.set(e[q], o);
        o += e[q].length;
      }
      g.setAttribute(k, new THREE.BufferAttribute(a, d));
    }
    const I = new Uint32Array(ni);
    let o = 0,
      v = 0;
    for (const e of L) {
      for (let i = 0; i < e.idx.length; i++) I[o + i] = e.idx[i] + v;
      o += e.idx.length;
      v += e.pos.length / 3;
    }
    g.setIndex(new THREE.BufferAttribute(I, 1));
    g.computeBoundingSphere();
    mesh.geometry.dispose();
    mesh.geometry = g;
    return ni / 3;
  }
  function zusammen() {
    const L = [...teile.values()];
    S.tris =
      fuege(O.erde, L, 4) +
      fuege(
        O.stein,
        L.map(e => e.s),
        3
      );
    S.stuecke = L.length;
    markDirty();
  }
  // every piece anew (after loading, forgetting, something laid over it) – some milliseconds a frame
  // the tall single plants of the meadow (garden/grass.js) go where a path has become bare – asked again when a piece turned to earth or grew over
  let staude = '',
    staudeT = 0;
  GRASS.zertreten = (x, y) => {
    const q = LAGE.zurueck(x, y),
      z = RN.zelle(G, q[0], q[1]);
    return z >= 0 && G.w[z] > 18;
  };
  function stauden(sek) {
    if ((staudeT += sek) < 12) return;
    staudeT = 0;
    let c = 0;
    for (let z = 0; z < n; z++) if (G.w[z] > 18) c++;
    const k = String(Math.round(c / 6));
    if (k === (staude || '0')) return;
    staude = k;
    footHideApply();
  }
  function alles() {
    for (let j = 0; j * ST < G.ny * G.c; j++) for (let i = 0; i * ST < G.nx * G.c; i++) warten.set(i + ',' + j, 99);
    bildAlt = true;
  }

  // ---------------- single footprints: in snow, in wet earth ----------------
  const SP = { L: [], max: 420, alt: false, art: '', geo: null, seite: 1, x: NaN, y: NaN };
  function sohle() {
    // a boot's sole, seen from above, toe up: pressed in – dark at the rim away from the light, the profile in it
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 160;
    const g = c.getContext('2d'),
      form = (dx, dy, k) => {
        g.beginPath();
        g.moveTo(32 + dx, 8 + dy + k);
        g.bezierCurveTo(56 + dx - k, 8 + dy + k, 58 + dx - k, 48 + dy, 50 + dx - k, 82 + dy);
        g.bezierCurveTo(47 + dx - k, 100 + dy, 52 + dx - k, 112 + dy, 48 + dx - k, 136 + dy - k);
        g.bezierCurveTo(44 + dx - k, 155 + dy - k, 20 + dx + k, 155 + dy - k, 17 + dx + k, 136 + dy - k);
        g.bezierCurveTo(14 + dx + k, 112 + dy, 17 + dx + k, 100 + dy, 14 + dx + k, 82 + dy);
        g.bezierCurveTo(4 + dx + k, 48 + dy, 8 + dx + k, 8 + dy + k, 32 + dx, 8 + dy + k);
        g.closePath();
      };
    g.filter = 'blur(2.5px)';
    form(0, 0, 0);
    g.fillStyle = 'rgba(255,255,255,0.72)';
    g.fill();
    g.filter = 'blur(1px)';
    g.save();
    form(0, 0, 4);
    g.clip();
    g.strokeStyle = 'rgba(120,120,120,0.55)';
    g.lineWidth = 3;
    for (let y = 16; y < 150; y += 9) {
      if (y > 90 && y < 108) continue; // the shank leaves no profile
      g.beginPath();
      g.moveTo(6, y + 5);
      g.lineTo(32, y - 2);
      g.lineTo(58, y + 5);
      g.stroke();
    }
    g.restore();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    return t;
  }
  function spurenMesh() {
    if (O.sohle) return;
    const g = new THREE.BufferGeometry(),
      N = SP.max,
      idx = new Uint16Array(N * 6),
      uv = new Float32Array(N * 8),
      nor = new Float32Array(N * 12);
    for (let i = 0; i < N; i++) {
      idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
      uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
      for (let k = 0; k < 4; k++) nor[i * 12 + k * 3 + 1] = 1;
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.setDrawRange(0, 0);
    const m = patchSV(
      new THREE.MeshStandardMaterial({
        map: sohle(),
        transparent: true,
        depthWrite: false,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -8,
      })
    );
    O.sohle = new THREE.Mesh(g, m);
    O.sohle.name = 'pfade-spuren';
    O.sohle.receiveShadow = true;
    O.sohle.renderOrder = 2;
    O.sohle.frustumCulled = false;
    O.sohle.userData.noMerge = true;
    scene.add(O.sohle);
    warmUp(O.sohle);
  }
  const artJetzt = () => (T.schnee > 0.45 ? 'schnee' : T.nass > 0.3 ? 'matsch' : '');
  // a foot set down at (x, y), going towards (ux, uy)
  function fuss(x, y, ux, uy) {
    const art = artJetzt();
    if (!art) return;
    if (art !== SP.art) SP.L.length = 0;
    SP.art = art;
    if (art === 'matsch') {
      const [u, v] = LAGE.zurueck(x, y);
      if (RN.tret(RN.wert(feld(), u, v)) < 0.55) return;
    }
    SP.seite = -SP.seite;
    const w = 0.085 + 0.02 * h2(x, y),
      a = Math.atan2(uy, ux) - SP.seite * 0.1 + (h2(y, x) - 0.5) * 0.12; // toes a little outward
    SP.L.push([x - uy * w * SP.seite, y + ux * w * SP.seite, a, SP.seite]);
    if (SP.L.length > SP.max) SP.L.shift();
    SP.alt = true;
  }
  function spuren() {
    if (SP.L.length && ((SP.art === 'schnee' && T.schnee < 0.15) || (SP.art === 'matsch' && T.nass < 0.12))) {
      SP.L.length = 0;
      SP.alt = true;
    }
    if (O.sohle && SP.L.length) {
      // the colour of the hollow: snow in its own shade, wet earth darker than round it; gone with what they lie in
      const m = O.sohle.material,
        s = SP.art === 'schnee',
        o = s ? clamp((T.schnee - 0.15) * 3, 0, 0.62) : clamp((T.nass - 0.12) * 2.5, 0, 0.7);
      if (Math.abs(m.opacity - o) > 0.02) {
        m.opacity = o;
        markDirty();
      }
      m.color.set(s ? 0x7f8ea6 : 0x2c2118);
      m.emissive.setRGB(0.1 * T.licht, 0.13 * T.licht, 0.19 * T.licht).multiplyScalar(s ? 1 : 0);
      m.roughness = s ? 0.9 : 0.42;
    }
    if (!SP.alt) return;
    SP.alt = false;
    if (!O.sohle && !SP.L.length) return;
    spurenMesh();
    const p = O.sohle.geometry.attributes.position,
      L = 0.15,
      B = 0.056;
    SP.L.forEach(([x, y, a, sd], i) => {
      const c = Math.cos(a),
        s = Math.sin(a),
        z = KERN.ground(x, y, 0) + 0.02;
      [
        [-L, B],
        [-L, -B],
        [L, -B],
        [L, B],
      ].forEach(([l, b], k) => {
        const q = b * sd;
        p.setXYZ(i * 4 + (sd > 0 ? k : k ^ 1), x + c * l - s * q, z, -(y + s * l + c * q));
      });
    });
    p.needsUpdate = true;
    O.sohle.geometry.setDrawRange(0, SP.L.length * 6);
    O.sohle.visible = SP.L.length > 0;
    S.spuren = SP.L.length;
    markDirty();
  }

  // ---------------- wet, dry, snow on the earth ----------------
  function farbe() {
    if (!O.eMat) return;
    const k = [T.nass, T.trocken, T.schnee].map(v => Math.round(v * 25)).join();
    if (k === T.gemalt) return;
    T.gemalt = k;
    const nass = T.nass,
      f = (1 - 0.52 * nass) * (1 + 0.34 * T.trocken * (1 - nass));
    O.eMat.color.setRGB(f * (1 + 0.05 * T.trocken), f * (1 + 0.02 * T.trocken), f * (1 - 0.03 * T.trocken));
    O.eMat.roughness = 1 - 0.62 * glatt(0.15, 0.8, nass);
    O.eMat.envMapIntensity = 0.8 + 0.5 * nass;
    if (O.mat) {
      O.mat.color.setScalar(1 - 0.42 * nass);
      O.mat.roughness = 0.95 - 0.35 * nass;
    }
    for (const m of [O.erde, O.stein]) m.visible = !!m.userData.voll && T.schnee < 0.4;
    if (O.tint) O.tint.visible = O.tint.visible && T.schnee < 0.4;
    if (T.schnee < 0.4 && !O.tint.visible) bildAlt = true;
    markDirty();
  }

  // ---------------- who walks ----------------
  const wer = new Map(); // who → [x, y] where the last bit of way ended
  function weiter(k, x, y, o) {
    const a = wer.get(k);
    if (!a) return void wer.set(k, [x, y, 0]);
    const dx = x - a[0],
      dy = y - a[1],
      d = Math.hypot(dx, dy);
    if (d < 0.12) return;
    a[0] = x;
    a[1] = y;
    if (d > 3) return void (a[2] = 0);
    tritt(x - dx, y - dy, x, y, o);
    if (o && o.hufe) return;
    a[2] += d;
    if (a[2] > 0.68) {
      a[2] = 0;
      if (inPoly(x, y, STREAM.GARTEN)) fuss(x, y, dx / d, dy / d);
    }
  }
  function ich() {
    if (P.mode !== 'walk' || P.air || (window.PLAY && PLAY.seated && PLAY.seated()) || (window.JET && JET.flying))
      return void wer.delete('ich');
    const a = wer.get('ich');
    if (a && Math.hypot(P.x - a[0], P.y - a[1]) < 0.12) return;
    if (floorInfo(P.x, P.y, P.feet + 0.01)[1] !== 'ground') return void wer.delete('ich');
    weiter('ich', P.x, P.y);
  }
  let andereT = 0;
  function andere() {
    const N = window.NPC;
    if (!N) return;
    for (const [k, w] of Object.entries(N.NPCS || {}))
      if (w && w.v > 0.05 && !(w.zOff > 0) && !w.drive) weiter(k, w.x, w.y);
    (N.GOATS || []).forEach((w, i) => w.v > 0.05 && weiter('ziege' + i, w.x, w.y, { n: 0.6, s: 0.12, hufe: true }));
  }

  // ---------------- the tick ----------------
  let sekT = 0,
    bogenT = 0;
  function takt(dt) {
    if (!S.an) return;
    ich();
    if ((andereT += dt) > 0.3) {
      andereT = 0;
      andere();
    }
    if (G.krumm.size) bogenT += dt;
    if ((sekT += dt) < 1) {
      if (warten.size > 3) arbeite(4); // (many pieces after loading: a few in every frame)
      return;
    }
    const t0 = performance.now(),
      sek = sekT;
    sekT = 0;
    if (deckT && (deckT -= sek) <= 0) {
      deckT = 0;
      deckNeu();
    }
    wetter();
    // the days that went by
    const t = CLOCK.t;
    if (t < zeit) zeit = t;
    else if (t - zeit > 180) {
      if (RN.vergiss(G, (t - zeit) / 1440, doyBei(zeit))) {
        offen = true;
        bildAlt = true;
        if (Math.abs((S.gewachsen = (S.gewachsen || 0) + t - zeit)) > 720) {
          S.gewachsen = 0;
          alles();
        }
      }
      zeit = t;
    }
    // bent grass rises: while somebody walks with every picture, afterwards in a few steps
    if (G.krumm.size && (bildAlt || bogenT > 4)) {
      RN.richte(G, bogenT);
      bogenT = 0;
      bildAlt = true;
    }
    bildT += sek;
    if (bildAlt) {
      mache();
      male();
      bildT = 0;
    }
    arbeite(5);
    farbe();
    spuren();
    stauden(sek);
    if (offen && (sichT += sek) > 15) sichere();
    S.ms = +(performance.now() - t0).toFixed(2);
    S.msMax = Math.max(S.msMax, S.ms);
  }
  function arbeite(ms) {
    if (!warten.size) return;
    mache();
    const t0 = performance.now();
    let ch = false;
    for (const [k, w] of [...warten]) {
      if (w < 2) continue; // (half a pass over the piece changes nothing one sees)
      const war = teile.has(k);
      if (stueck(k) || war) ch = true;
      if (performance.now() - t0 > ms) break;
    }
    if (ch) S.neu = true;
    let mehr = false;
    for (const w of warten.values()) if (w >= 90) mehr = true;
    if (S.neu && !mehr) {
      S.neu = false;
      zusammen();
    }
  }
  function deckNeu() {
    deck = GRASS.footRects ? GRASS.footRects() : [];
    zu = new Uint8Array(n);
    alles();
  }
  if (S.an) {
    KERN.tick(dt => {
      try {
        takt(dt);
      } catch (e) {
        if (!S.fehler) console.warn('gg_pfade', e);
        S.fehler = String((e && e.message) || e);
        S.an = false;
      }
    }, 'gg/gg_pfade');
    deckT = 0.5;
    for (const e of ['gbau:geaendert', 'phase', 'gbau:modus']) KERN.on(e, () => (deckT = 0.4));
  }
  // ---------------- for others ----------------
  const zurWelt = L => L.map(l => Object.assign({}, l, { P: l.P.map(q => LAGE.nach(q[0], q[1])) }));
  const linien = o => {
    deck = GRASS.footRects ? GRASS.footRects() : []; // (asked right after a step back: what lay on it is gone)
    return zurWelt(RN.linien(G, o)).filter(l => l.P.some(q => aufGras(q[0], q[1])));
  };
  let alt = null;
  function neu() {
    alt = G.w.slice();
    RN.leeren(G);
    SP.L.length = 0;
    SP.alt = true;
    offen = true;
    alles();
    sichere();
    return true;
  }
  function zurueck() {
    if (!alt) return false;
    G.w.set(alt);
    alt = null;
    offen = true;
    alles();
    sichere();
    return true;
  }
  function schau(g) {
    S.gezeigt = g || null;
    zu = new Uint8Array(n);
    alles();
  }
  return {
    S,
    O,
    G,
    T,
    tritt,
    gehe,
    linien,
    neu,
    zurueck,
    schau,
    sichere,
    aufGras,
    leer: () => !G.w.some(w => w > 0.5),
    // for tests and pictures: everything that waits, now
    jetzt() {
      deckNeu();
      wetter();
      if (G.krumm.size === 0 || bildAlt) bildAlt = true;
      mache();
      male();
      while ([...warten.values()].some(w => w >= 2)) arbeite(1e9);
      if (S.neu) zusammen();
      farbe();
      spuren();
      stauden(99);
    },
  };
})();
window.GGPFADE = GGPFADE;
