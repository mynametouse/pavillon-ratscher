// ===================== V25 maschinen: the one material of all machines (MODSTOFF) =====================
// Paint rubbed through at the edges, tables polished by work, raw cast iron, rubber, cloth, sawdust on everything that looks up: one standard material whose
// colour comes from the corners; the colour's fourth number says how the surface behaves (MODFORM.ART) and how much dust lies there. One new program for
// the whole workshop; two small textures: the pattern (scratches, clouds, grain) and the sheet of pictures (werk/mod_muster.js).
//   MODSTOFF.mat('mw' | 'mw_klar')     the materials (gbau/gb_3d.js asks for them by these names)
//   MODSTOFF.geo(q)                    the geometry of one piece MODFORM.sammler().fertig() hands out, in three's frame (x, up, −y)
//   MODSTOFF.gruppe(S, { teile })      a group with one mesh per material; what moves (S.los) comes as a mesh or a group of its own, named by its id
//   MODSTOFF.GLSL                      the surface as the shader reckons it (a test compares it with the preview's)
import * as THREE from 'three';
import { ANISO, patchSV, plain } from '../core/assets.js';
import { MODFORM } from './mod_form.js';
import { MODMUSTER } from './mod_muster.js';
export const MODSTOFF = (() => {
  let T = null;
  function bilder() {
    if (T) return T;
    const n = 256,
      d = new THREE.DataTexture(MODMUSTER.detail(n), n, n, THREE.RGBAFormat);
    d.wrapS = d.wrapT = THREE.RepeatWrapping;
    d.magFilter = THREE.LinearFilter;
    d.minFilter = THREE.LinearMipmapLinearFilter;
    d.generateMipmaps = true;
    d.anisotropy = ANISO;
    d.name = 'maschinen muster';
    d.needsUpdate = true;
    const c = document.createElement('canvas');
    c.width = c.height = MODFORM.N;
    MODMUSTER.zeichne(c.getContext('2d'));
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = ANISO;
    map.name = 'maschinen bilder';
    return (T = { d, map });
  }
  // mwC the colour, mwR roughness, mwM metal, mwE what shines by itself; vMapUv in metres (in the sheet for a picture)
  const GLSL = `
    float mwA = vColor.a * 16.0 + 0.004, mwD = fract( mwA ) , mwR = 0.5, mwM = 0.0, mwE = 0.0;
    int mwK = int( floor( mwA ) );
    vec3 mwC = vColor.rgb;
    vec2 mwU = vMapUv;
    vec4 mw1 = texture2D( uMW, mwU * 2.0 ), mw2 = texture2D( uMW, mwU.yx * 0.43 + 0.17 );
    if ( mwK == 0 ) {
      mwC *= 0.93 + 0.14 * mw2.g; mwC *= 1.0 - 0.22 * smoothstep( 0.58, 0.95, mw2.a );
      mwC = mix( mwC, mwC * 1.35 + 0.025, 0.30 * smoothstep( 0.55, 0.95, mw1.r ) );
      mwR = 0.44 + 0.22 * mw2.g + 0.06 * mw1.b;
    } else if ( mwK == 1 ) {
      float w = smoothstep( 0.40, 0.66, 0.65 * mw1.g + 0.35 * mw2.g );
      mwC = mix( mwC * 0.96, vec3( 0.33, 0.34, 0.35 ), 0.72 * w ); mwM = 0.65 * w; mwR = mix( 0.5, 0.36, w );
    } else if ( mwK == 2 ) {
      float l = texture2D( uMW, vec2( mwU.x * 1.1, mwU.y * 7.0 ) ).r, m = texture2D( uMW, vec2( mwU.x * 0.7, mwU.y * 2.3 ) ).g;
      mwC *= 0.80 + 0.16 * m + 0.16 * l; mwC = mix( mwC, mwC * vec3( 0.80, 0.70, 0.58 ), 0.55 * smoothstep( 0.62, 0.92, mw2.a ) );
      mwR = 0.27 + 0.15 * m + 0.14 * l; mwM = 0.86;
    } else if ( mwK == 3 ) {
      mwC *= 0.72 + 0.32 * mw1.b + 0.24 * mw2.g; mwR = 0.66 + 0.14 * mw2.g; mwM = 0.42;
    } else if ( mwK == 4 ) {
      mwC *= 0.80 + 0.30 * mw2.g + 0.08 * mw1.r; mwR = 0.42 + 0.22 * mw1.g; mwM = 0.68;
    } else if ( mwK == 5 ) {
      float l = texture2D( uMW, vec2( mwU.x * 0.6, mwU.y * 11.0 ) ).g;
      mwC *= 0.84 + 0.24 * l; mwR = 0.34 + 0.16 * l; mwM = 0.82;
    } else if ( mwK == 6 ) {
      mwC *= 0.86 + 0.28 * mw1.g; mwR = 0.84;
    } else if ( mwK == 7 ) {
      mwC *= 0.93 + 0.12 * mw2.g; mwR = 0.40 + 0.14 * mw1.g;
    } else if ( mwK == 8 ) {
      float g = texture2D( uMW, vec2( mwU.x * 0.55, mwU.y * 5.3 ) ).g, h = texture2D( uMW, vec2( mwU.x * 0.9, mwU.y * 13.0 ) ).g;
      mwC *= 0.62 + 0.40 * g + 0.36 * h; mwC *= mix( vec3( 1.0 ), vec3( 0.84, 0.72, 0.58 ), 0.5 * smoothstep( 0.55, 0.9, mw2.a ) ); mwR = 0.62 + 0.16 * g;
    } else if ( mwK == 9 ) {
      mwC *= 0.76 + 0.34 * mw2.g + 0.12 * mw1.b; mwR = 0.96;
    } else if ( mwK == 10 ) {
      vec4 s = texture2D( uMW, mwU * 9.0 );
      mwC *= 0.46 + 0.52 * s.b + 0.30 * s.g + 0.22 * mw1.g; mwR = 1.0;
    } else if ( mwK == 11 ) {
      mwC *= texture2D( map, mwU ).rgb; mwR = 0.42; mw1 = texture2D( uMW, mwU * 3.1 ); mw2 = mw1;
    } else if ( mwK == 12 ) {
      vec4 s = texture2D( uMW, mwU * 8.0 ); float w = texture2D( uMW, vec2( mwU.x * 0.25, mwU.y * 3.0 ) ).g;
      mwC *= 0.62 + 0.62 * s.b; mwC = mix( mwC, vec3( 0.52, 0.36, 0.19 ), 0.45 * smoothstep( 0.5, 0.85, w ) ); mwR = 0.95;
    } else if ( mwK == 13 ) {
      mwC *= 0.88 + 0.18 * mw2.g; mwR = 0.88;
    } else if ( mwK == 14 ) {
      mwE = 1.0; mwR = 0.3;
    } else {
      float r = abs( fract( mwU.x / 0.026 ) - 0.5 ) * 2.0;
      mwC *= 0.34 + 0.9 * smoothstep( 0.05, 0.85, r ); mwR = 0.6;
    }
    // sawdust: on what looks up, first in the hollows of the clouds, thicker the more it catches
    vec3 mwN = inverseTransformDirection( normalize( vNormal ), viewMatrix );
    float mwS = smoothstep( 0.60, 0.97, mwN.y ) * smoothstep( 1.02 - mwD, 1.32 - 0.8 * mwD, 0.23 + 0.36 * mw2.g + 0.34 * mw1.g + 0.27 * mw1.b );
    mwC = mix( mwC, vec3( 0.60, 0.43, 0.23 ) * ( 0.72 + 0.5 * mw1.b ), 0.80 * mwS );
    mwR = mix( mwR, 1.0, mwS ); mwM *= 1.0 - mwS;`;
  const M = {};
  function mat(k = 'mw') {
    if (M[k]) return M[k];
    let m;
    if (k === 'mw_klar') {
      m = plain({
        color: 0xc3d2d8,
        roughness: 0.08,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        side: THREE.DoubleSide,
        forceSinglePass: true,
      });
    } else {
      const { d, map } = bilder();
      m = new THREE.MeshStandardMaterial({ color: 0xffffff, map, vertexColors: true, roughness: 0.5, metalness: 0 });
      m.onBeforeCompile = sh => {
        sh.uniforms.uMW = { value: d };
        sh.fragmentShader =
          'uniform sampler2D uMW;\n' +
          sh.fragmentShader
            .replace('#include <map_fragment>', '')
            .replace('#include <color_fragment>', GLSL + '\n    diffuseColor.rgb *= mwC;')
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mwR;')
            .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mwM;')
            .replace(
              '#include <emissivemap_fragment>',
              '#include <emissivemap_fragment>\n    totalEmissiveRadiance += mwC * mwE * 1.6;'
            );
      };
      m.customProgramCacheKey = () => 'mw1';
      patchSV(m);
    }
    m.name = k;
    return (M[k] = m);
  }
  function geo(q) {
    const n = q.pos.length,
      pos = new Float32Array(n),
      nor = new Float32Array(n);
    for (let i = 0; i < n; i += 3) {
      pos[i] = q.pos[i];
      pos[i + 1] = q.pos[i + 2];
      pos[i + 2] = -q.pos[i + 1];
      nor[i] = q.nor[i];
      nor[i + 1] = q.nor[i + 2];
      nor[i + 2] = -q.nor[i + 1];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(q.uv.slice(), 2));
    g.setAttribute('color', new THREE.BufferAttribute(q.col.slice(), 4));
    return g;
  }
  // one geometry of several pieces of the same material
  function eins(L) {
    if (L.length === 1) return geo(L[0]);
    const zusammen = k => {
      const F = new Float32Array(L.reduce((s, q) => s + q[k].length, 0));
      let o = 0;
      for (const q of L) {
        F.set(q[k], o);
        o += q[k].length;
      }
      return F;
    };
    return geo({ pos: zusammen('pos'), nor: zusammen('nor'), uv: zusammen('uv'), col: zusammen('col') });
  }
  function gruppe(S) {
    const G = new THREE.Group(),
      by = new Map();
    for (const q of S.fertig()) {
      const k = q.los + '|' + q.stoff;
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(q);
    }
    for (const [k, L] of by) {
      const [los, st] = k.split('|'),
        m = new THREE.Mesh(eins(L), mat(st));
      m.name = los || st;
      m.castShadow = st === 'mw';
      m.receiveShadow = st === 'mw';
      if (los) m.userData.los = los;
      G.add(m);
    }
    return G;
  }
  return { mat, geo, gruppe, GLSL };
})();
if (typeof window !== 'undefined') window.MODSTOFF = MODSTOFF;
