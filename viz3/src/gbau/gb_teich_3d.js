// ===================== natur-flaechen 8: a dug pond, laid into the garden's closed ground and drawn (GBTEICH3D) =====================
// The ground of the garden is one closed surface, and the pond of gb_teich.js lies below it. So it is drawn before the ground, with a lid: first the
// basin, its stones, its water and what grows in it, then an invisible lid at the lawn's height that writes nothing but its depth. The ground comes
// later, lies behind the lid and stays away from there – what one sees is the pond in its hollow, right from every side, without a change to the ground
// or its shader. All of it is opaque to the renderer (the water mixes itself with the pebbles below: CustomBlending in the opaque pass).
// Along its rim the pond follows the lawn, further in it lies level at the lowest place of the rim – uphill the bank is higher, as one digs it.
//   GBTEICH3D.mat(key, holen)       the material of a key 'teich_…' (holen(key): a material of gb_3d.js)
//   GBTEICH3D.mesh(m, key)          its place in the order of drawing, its shadows
//   GBTEICH3D.geo(p)                the water lilies as geometry, in the state of today
//   GBTEICH3D.lege(L, e, toSite)    lays one of its geometries on the ground
//   GBTEICH3D.liegt(L, on)          the pond stands (or no longer): who walks in it wades → true when the ground changed
//   GBTEICH3D.LAGE                  the ponds that lie: [{ id, x, y, c, s, F, lo, R }]
import * as THREE from 'three';
import { plain } from '../core/assets.js';
import { KERN } from '../core/kern.js';
import { GBKARTEN } from './gb_karten.js';
import { GBHUEGEL3D } from './gb_huegel_3d.js';
import { GBTEICH } from './gb_teich.js';
import { GBWEG3D } from './gb_weg3d.js';
import { GBWIESE3D } from './gb_wiese_3d.js';
export const GBTEICH3D = (() => {
  const LAGE = [],
    WATT = 0.42; // one wades to the knee, no deeper
  // before the garden's ground (0), after the sky (−10)
  const ORDNUNG = {
    grund: -7,
    stein1: -7,
    stein2: -7,
    stein3: -7,
    lose: -7,
    wasser: -6,
    blatt: -5,
    gruen: -5,
    deckel: -4,
  };
  const art = key => key.slice(6);
  // the lawn's own height, without any pond
  const boden = (x, y) => GBHUEGEL3D.flach(x, y) + GBHUEGEL3D.hoehe(x, y);

  // ---------------- materials ----------------
  // still water over a ground one sees: the colour and the cover come point by point (gb_teich.js: clear at the edge, dark over the deep). What stands round
  // a pond is mirrored in it – low down hedges and trees, above them the sky –, two faint ripples drift over it, gusts pass in patches.
  function wasser(holen) {
    const m0 = holen('w_wasser'), // (the brook's ripples)
      U = { value: 0 },
      m = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 0.06,
        metalness: 0,
        envMapIntensity: 1,
        normalMap: (m0 && m0.normalMap) || null,
      });
    m.name = 'teich_wasser';
    m.normalScale.set(0.1, 0.1);
    m.blending = THREE.CustomBlending;
    m.blendSrc = THREE.SrcAlphaFactor;
    m.blendDst = THREE.OneMinusSrcAlphaFactor;
    m.blendSrcAlpha = THREE.OneFactor;
    m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    m.userData.wasser = { tempo: 1 };
    m.onBeforeCompile = sh => {
      sh.uniforms.uTz = U;
      sh.fragmentShader =
        'uniform float uTz;\n' +
        sh.fragmentShader
          .replace(
            '#include <normal_fragment_maps>',
            `
      #ifdef USE_NORMALMAP
      { vec3 n1 = texture2D( normalMap, vNormalMapUv + vec2( uTz * 0.011, uTz * 0.007 ) ).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D( normalMap, vNormalMapUv * 2.7 + vec2( - uTz * 0.017, uTz * 0.013 ) ).xyz * 2.0 - 1.0;
        float bo = texture2D( normalMap, vNormalMapUv * 0.11 + vec2( uTz * 0.006, uTz * 0.003 ) ).x;
        vec3 mapN = normalize( vec3( ( n1.xy * 0.7 + n2.xy * 0.45 ) * normalScale * ( 0.35 + 1.5 * smoothstep( 0.42, 0.66, bo ) ), 1.0 ) );
        normal = normalize( tbn * mapN ); }
      #endif`
          )
          .replace(
            '#include <lights_fragment_end>',
            `#include <lights_fragment_end>
      { vec3 wR = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix );
        float wS = smoothstep( 0.04, 0.44, wR.y + 0.045 * sin( atan( wR.z, wR.x ) * 11.0 ) );
        reflectedLight.indirectSpecular *= mix( vec3( 0.12, 0.15, 0.08 ), vec3( 1.0 ), wS ); }`
          )
          .replace(
            '#include <opaque_fragment>',
            `#include <opaque_fragment>
      { float wF = pow( 1.0 - saturate( dot( normal, geometryViewDir ) ), 4.0 );
        gl_FragColor.a = max( diffuseColor.a, max( wF * 0.85, saturate( 1.5 * luminance( reflectedLight.directSpecular + reflectedLight.indirectSpecular ) ) ) ); }`
          );
    };
    m.customProgramCacheKey = () => 'teichwasser2';
    m.onBeforeRender = () => {
      U.value = (performance.now() / 1000) % 5000;
    };
    return m;
  }
  function deckel() {
    const m = new THREE.MeshBasicMaterial({ colorWrite: false, fog: false });
    // (a little nearer to the eye than the ground it keeps away)
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -4;
    m.name = 'teich_deckel';
    return m;
  }
  function mat(key, holen) {
    const a = art(key);
    if (a === 'wasser') return wasser(holen);
    if (a === 'deckel') return deckel();
    if (a === 'grund') return holen('weg_kies');
    if (a === 'lose') return holen('weg_lose');
    if (a === 'blatt') {
      const m = plain({ vertexColors: true, roughness: 0.42, metalness: 0, envMapIntensity: 0.7 }); // pads shine a little
      m.name = 'teich_blatt';
      return m;
    }
    if (a === 'gruen') return holen('gruen');
    return holen('gel_stein' + a.slice(-1));
  }
  function mesh(m, key) {
    const a = art(key);
    m.renderOrder = ORDNUNG[a] ?? -5;
    m.castShadow = a === 'gruen' || a.startsWith('stein');
    m.receiveShadow = a !== 'deckel';
  }

  // a part { t: 'seerosen' } in the state of today
  function geo(p) {
    const S = GBTEICH.seerosen(p.liste, p.tag ?? GBKARTEN.doy());
    return GBWEG3D.netz({ pos: S.pos, nor: S.nor, tri: S.tri, uv: S.uv, c: S.c });
  }

  // ---------------- laid on the ground ----------------
  const glatt = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // the lowest and the highest place of the lawn along the rim
  function ebene(L, toSite) {
    if (L.teich && L.teich.r === L.r) return L.teich;
    const F = GBTEICH.feld(L.B.o.f, L.B.o.ufer);
    let lo = 1e9,
      hi = -1e9;
    for (const q of F.P) {
      const p = toSite(L.r, q[0], q[1]),
        z = boden(p[0], p[1]);
      lo = Math.min(lo, z);
      hi = Math.max(hi, z);
    }
    // (what the plan's other waters and the adviser ask for: the water's level, how far the lawn falls along the rim)
    L.lvl0 = L.lvl = lo - GBTEICH.WS;
    L.relief = hi - lo;
    return (L.teich = { r: L.r, F, lo, hi });
  }
  // how far a place d metres inside the rim lies level instead of following the lawn
  const eben = d => glatt(GBTEICH.LIPPE, GBTEICH.LIPPE + 0.36, d);
  function lege(L, e, toSite) {
    const E = ebene(L, toSite);
    // (a plant stands level with its foot)
    if (
      GBWIESE3D.lege(L, e, (x, y) => {
        const q = toSite(L.r, x, y),
          g = boden(q[0], q[1]);
        return g + (E.lo - g) * eben(E.F.innen(x, y)) - L.gz;
      })
    )
      return;
    const a = art(e.m),
      p = e.g.attributes.position,
      b = e.base,
      M = new Map();
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3],
        y = -b[i * 3 + 2];
      let z;
      if (a === 'wasser') z = E.lo;
      else {
        // (stones, plants: many corners at the same few places)
        const k = Math.round(x * 12) * 65536 + Math.round(y * 12);
        z = a === 'grund' || a === 'deckel' ? undefined : M.get(k);
        if (z === undefined) {
          const q = toSite(L.r, x, y),
            g = boden(q[0], q[1]),
            w = a === 'deckel' ? 0 : eben(E.F.innen(x, y));
          z = g + (E.lo - g) * w;
          M.set(k, z);
        }
      }
      p.setY(i, b[i * 3 + 1] + z - L.gz);
    }
    p.needsUpdate = true;
    // grain and tone of the pebbles as on the ways
    if (a === 'grund') {
      e.flur = e.flur || { g: e.g, m: 'weg_kies', base: e.base };
      GBWEG3D.lege(L, e.flur, toSite);
      e.g.computeVertexNormals();
    } else if (a === 'wasser') {
      const uv = e.g.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const q = toSite(L.r, b[i * 3], -b[i * 3 + 2]);
        uv.setXY(i, q[0] / 1.4, q[1] / 1.4);
      }
      uv.needsUpdate = true;
    }
    e.g.computeBoundingSphere();
  }

  // ---------------- who walks in it wades ----------------
  KERN.provide(
    'ground',
    (x, y, z) => {
      // (−100: the blades of the lawn ask where their foot stands – for them the edge is where it was)
      if (!LAGE.length || z === -100) return undefined;
      for (const m of LAGE) {
        const dx = x - m.x,
          dy = y - m.y;
        if (dx > m.R || dx < -m.R || dy > m.R || dy < -m.R) continue;
        const lx = dx * m.c + dy * m.s,
          ly = -dx * m.s + dy * m.c,
          t = m.F.tiefe(lx, ly);
        if (t <= 0.02) continue;
        const g = boden(x, y),
          w = eben(m.F.innen(lx, ly));
        return g + (m.lo - g) * w - Math.min(t, WATT);
      }
      return undefined;
    },
    14
  );
  function liegt(L, on) {
    if (L.it.typ !== 'teich-frei') return false;
    const it = L.it,
      i = LAGE.findIndex(m => m.id === it.id),
      war = i >= 0 ? LAGE[i] : null;
    if (!on) {
      if (war) LAGE.splice(i, 1);
      return !!war;
    }
    if (!L.teich) return false;
    const a = (it.az * Math.PI) / 180,
      m = {
        id: it.id,
        x: it.x,
        y: it.y,
        c: Math.sin(a),
        s: Math.cos(a),
        F: L.teich.F,
        lo: L.teich.lo,
        R: Math.hypot(L.B.foot.hx, L.B.foot.hy) + 0.2,
      };
    if (war && war.x === m.x && war.y === m.y && war.c === m.c && war.s === m.s && war.F === m.F && war.lo === m.lo)
      return false;
    if (war) LAGE[i] = m;
    else LAGE.push(m);
    return true;
  }
  return { LAGE, ORDNUNG, mat, mesh, geo, lege, liegt, boden };
})();
window.GBTEICH3D = GBTEICH3D;
