// ===================== natur-flaechen 4: the plants of free beds and meadows, drawn (GBGRUEN3D) =====================
// gb_gruen.js builds the plants (triangles, colours, how far the wind moves each corner); here they become one geometry per bed and one material for
// all of them. One program of its own ('gbgruen'): the picture of leaves and petals with its alpha test, a colour per corner, the wind of the garden's
// grass (wetter/wx_wind.js), leaves lit from both sides alike and without a mirror of the sky. gbau/gb_buendel.js merges all beds into one draw call.
//   GBGRUEN3D.material()          the shared material
//   GBGRUEN3D.geo(p)              a part { t: 'gruen', liste } as geometry in the group's frame, in the state of today (GBKARTEN.doy)
//   GBGRUEN3D.boden(ground)       ground heights remembered place by place (a bed has tens of thousands of corners)
//   GBGRUEN3D.S                   { teile, tris, ms } what was built last
import * as THREE from 'three';
import { patchSV } from '../core/assets.js';
import { GBGRUEN } from './gb_gruen.js';
import { GBKARTEN } from './gb_karten.js';
export const GBGRUEN3D = (() => {
  const S = { teile: 0, tris: 0, ms: 0, atlas: 0 };
  let MAT = null;
  // the uniforms of the garden's wind. Its module (wetter/wx_wind.js) stands further down in the load order; what it does to the lawn's material –
  // hand these uniforms to a shader – is asked for here (GRASS.wxSway), so the beds bend with the same gusts as the grass beside them
  function wind() {
    const sh = { uniforms: {}, vertexShader: '#include <project_vertex>' },
      m = {};
    if (window.GRASS && GRASS.wxSway) {
      GRASS.wxSway(m);
      if (m.onBeforeCompile) m.onBeforeCompile(sh);
    }
    const U = sh.uniforms;
    return {
      wxSw: U.wxSw || { value: [0, 0, 0, 0] },
      wxSwD: U.wxSwD || { value: [1, 0] },
      wxGr: U.wxGr || { value: [0, 0] },
    };
  }
  function material() {
    if (MAT) return MAT;
    const t0 = performance.now(),
      A = GBGRUEN.atlas(),
      T = new THREE.DataTexture(A.px, A.n, A.n, THREE.RGBAFormat, THREE.UnsignedByteType);
    T.colorSpace = THREE.SRGBColorSpace;
    T.magFilter = THREE.LinearFilter;
    T.minFilter = THREE.LinearMipmapLinearFilter;
    T.generateMipmaps = true;
    T.anisotropy = 4;
    T.needsUpdate = true;
    T.name = 'gruen-atlas';
    S.atlas = +(performance.now() - t0).toFixed(1);
    const m = new THREE.MeshStandardMaterial({
      map: T,
      vertexColors: true,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0,
      envMapIntensity: 0.65,
    });
    m.name = 'gruen';
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, wind(), { uGbMehr: { value: 0.4 } });
      sh.vertexShader =
        'uniform vec4 stimN; uniform vec4 wxSw; uniform vec2 wxSwD; uniform vec2 wxGr;\nattribute float wind;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          // v26-blick: what is lower than the snow (stimN.y, render/stimmung.js) lies under it – the sward of a planned meadow stood on it as grey plates. The wind
          // says how high a place is: up to a hand's breadth 5 mm a metre and height
          `#include <begin_vertex>
  transformed.y -= 0.08 * stimN.y * ( 1.0 - smoothstep( 0.003, 0.0065, wind ) );
  if ( wind > 0.0 && wxGr.x > 0.0005 ) {
    vec3 wo = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
    float al = dot( wo.xz, wxSwD );
    float wave = 0.62 + 0.38 * sin( wxSw.z * 1.9 - al * 0.7 ) * sin( wxSw.z * 0.73 - al * 0.23 + 1.3 );
    float b = wxGr.x * wave + wxGr.y * sin( wxSw.z * 7.3 + wo.x * 5.7 + wo.z * 4.9 );
    transformed += transpose( mat3( modelMatrix ) ) * vec3( wxSwD.x * b, - 0.25 * b * b, wxSwD.y * b ) * wind * 1.7;
  }`
        );
      sh.fragmentShader = ('uniform float uGbMehr;\n' + sh.fragmentShader)
        // a leaf is lit the same from both sides: its corners' normals already lean out and up
        .replace(
          '#include <normal_fragment_begin>',
          'float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;\n  vec3 normal = normalize( vNormal );\n  vec3 nonPerturbedNormal = normal;'
        )
        // small in the distance the pictures' alpha thins out: a stalk's flower would vanish – the cover is kept (the meadow's sheet brings its own smaller pictures: 0)
        .replace(
          '#include <alphatest_fragment>',
          '{ vec2 gT = vec2( textureSize( map, 0 ) ), gX = dFdx( vMapUv * gT ), gY = dFdy( vMapUv * gT );\n  diffuseColor.a *= 1.0 + uGbMehr * max( 0.0, 0.5 * log2( max( dot( gX, gX ), dot( gY, gY ) ) ) ); }\n  #include <alphatest_fragment>'
        )
        .replace(
          '#include <lights_fragment_end>',
          '#include <lights_fragment_end>\n  reflectedLight.indirectSpecular *= 0.15; reflectedLight.directSpecular *= 0.35;'
        );
    };
    m.customProgramCacheKey = () => 'gbgruen';
    return (MAT = patchSV(m));
  }
  function geo(p) {
    const t0 = performance.now(),
      n = GBGRUEN.netz(p.liste, { tag: p.tag ?? GBKARTEN.doy(), fein: p.fein ?? 1, schnitt: p.schnitt }),
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(n.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n.nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(n.uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(n.col, 4));
    g.setAttribute('wind', new THREE.BufferAttribute(n.wind, 1));
    g.setIndex(new THREE.BufferAttribute(n.idx, 1));
    S.teile++;
    S.tris = n.n;
    S.ms = +(performance.now() - t0).toFixed(1);
    return g;
  }
  function boden(ground) {
    const M = new Map();
    return (x, y) => {
      const k = Math.round(x * 5) * 65536 + Math.round(y * 5);
      let z = M.get(k);
      if (z === undefined) M.set(k, (z = ground(x, y)));
      return z;
    };
  }
  return { S, material, geo, boden };
})();
window.GBGRUEN3D = GBGRUEN3D;
