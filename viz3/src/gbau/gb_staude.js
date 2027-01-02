// ===================== natur-stauden 8: the plants of the beds in the garden – near as small models, far as their pictures (GBSTAUDE) =====================
// Falko, 22.12.2026: „absolutes Top-Niveau …, was Detailliertheit und wirklich auch Details der Objekte angeht“. Whoever kneels before a bed sees leaves
// with veins, buds, a faded flower beside an open one; from some metres on the same plant is three cards with its own picture on them.
//   near   every plant within R1 m of the eye, written into ONE net (one draw call, one in the sun's shadow): the fine model up to about 2.5 m, the
//          coarse one behind it. Only what comes or goes is written when the eye has moved by a step; at most TRIS triangles.
//   far    three cards a plant (two upright, crossed; one lying, for the look from above) with the pictures of gb_staude_karte.js, part of the thing's
//          own geometry (gb_3d.js merges it, gb_buendel.js draws all beds in one call).
//   between them a pattern of noise decides pixel by pixel, both sides with the same one: nothing jumps, nothing shines through.
// One shader program for both and one for their shadow. Lit from behind a leaf glows (its picture says how much light it lets through); its depth in the
// plant darkens the sky's light; stalks and spikes are bands that turn their broad side to the eye. Models, leaves and pictures come from the worker
// lazy/stauden.js; until the first answer the cards are clear (a fraction of a second).
//   GBSTAUDE.kennt(art)               there is a model of that kind (ids of BWARTEN.beet and of gb_gruen_arten.js)
//   GBSTAUDE.geo(liste, tag)          [{ art, c: [x, y, z up], s: scale, k: seed, auf? }] → the cards as one geometry; userData.stauden: what the near net
//                                     reads, userData.blueten: open flowers { x, y, z, n, r, art } in the net's frame (for the insects)
//   GBSTAUDE.fuege(geos)              merges card geometries with what they carry · .gilt(geo, tag) one kept from before is shown again on that day (false:
//                                     build it anew)
//   GBSTAUDE.material()               the cards' material · .netz(mesh) makes a mesh with such a geometry one of ours (shadow)
//   GBSTAUDE.stiel(art, k, o)         a cut stalk with its flower: { geo, mat, l, blueten } – foot at 0, upwards y (bunches, harvest, vases)
//   GBSTAUDE.fruechte(false)          plants without what ripens on them (someone else hangs it up to be picked)
//   GBSTAUDE.S                        { arten, bereit, nah, tris, ecken, ms … } · .fertig() → Promise: everything asked for has come (tests, pictures)
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GERAET } from '../boot/geraet.js';
import { BASE, cam, QS, R, scene } from '../core/head.js';
import { markDirty, patchSV } from '../core/assets.js';
import { BILDDA } from '../core/bild_da.js';
import { KERN } from '../core/kern.js';
import { RENDER } from '../render/render.js';
import { P } from '../game/walkable.js';
import { GBSTAUDEKIT as KIT } from './gb_staude_kit.js';
import { GBSTAUDEBAU as SB } from './gb_staude_bau.js';
import { GBSTAUDEWERK } from './gb_staude_werk.js';
import { GBSTAUDEPLATZ, SCHAERFE } from './gb_staude_platz.js';
export const GBSTAUDE = (() => {
  const S = {
    an: !QS.has('nostauden'), // the near models (?nostauden: cards only)
    arten: 0,
    bereit: 0,
    offen: 0,
    nah: 0,
    tris: 0,
    ecken: 0,
    wahlen: 0,
    ms: 0,
    msMax: 0,
    werkMs: 0,
    voll: 0,
    fehler: '',
    fruechte: true,
  };
  const { min, max, floor, hypot, sin, cos, sqrt, round, abs } = Math;
  // metres from the eye: [fine … coarse] a band, [near … cards] a band – by the render tier; „schnell“ has cards only
  // (planer: „schnell“ has the coarse ones right before one's feet: a card seen from a step away is a blur, the spikes of a tall grass stood in the air like
  // sausages. The net and its program are there on every tier; half the triangles. And on the cards a stalk is a pixel wide at least. V64: everywhere, not only in the
  // general planner – on Falko's laptop, tier „schnell“, stalks stood in the sky in pieces. <html data-stauden="karten"> or ?nurkarten: cards only, as before)
  const NAHAUF =
      !(typeof document !== 'undefined' && document.documentElement?.dataset?.stauden === 'karten') &&
      !QS.has('nurkarten'),
    WEITE = {
      hoch: [2.5, 2.9, 8, 9.2],
      mittel: [2.1, 2.5, 7, 8.2],
      schnell: NAHAUF ? [0, 0.001, 3.2, 4] : null,
    };
  const TRIS = { hoch: 60000, mittel: 60000, schnell: 30000 },
    NV = 90000, // corners and indices of the near net
    NI = 270000,
    NA = 64; // kinds at once
  const h01 = (k, s) => {
    let x = Math.imul((k | 0) ^ Math.imul(s | 0, 0x9e3779b1), 0x85ebca6b);
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35);
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  };

  // ------------------------------------------------ pictures ------------------------------------------------
  const TX = {};
  // an empty picture on the graphics chip that is filled piece by piece
  function leer(w, h, srgb, name) {
    const t = new THREE.DataTexture(null, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.source.dataReady = false;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    t.name = name;
    return t;
  }
  // V63: on a phone all four at half their size (seventy megabytes, seventeen then)
  const KLEIN = GERAET.leicht ? 1 : 0;
  function bilder() {
    if (TX.blatt) return TX;
    TX.blatt = leer(KIT.ATLAS.n >> KLEIN, KIT.ATLAS.m >> KLEIN, true, 'stauden-blatt');
    TX.blattN = leer((KIT.ATLAS.n / 2) >> KLEIN, (KIT.ATLAS.m / 2) >> KLEIN, false, 'stauden-blatt-n');
    TX.karte = leer(2048 >> KLEIN, 2048 >> KLEIN, true, 'stauden-karte');
    TX.karteN = leer(1024 >> KLEIN, 1024 >> KLEIN, false, 'stauden-karte-n');
    return TX;
  }
  // four points become one; what is transparent gives no colour
  function halb(px, w, h, voll) {
    const W = w >> 1,
      H = h >> 1,
      o = new Uint8Array(W * H * 4);
    for (let y = 0, k = 0; y < H; y++)
      for (let x = 0; x < W; x++, k += 4) {
        const a = (y * 2 * w + x * 2) * 4,
          b = a + 4,
          c = a + w * 4,
          d = c + 4,
          s = px[a + 3] + px[b + 3] + px[c + 3] + px[d + 3];
        for (let i = 0; i < 3; i++)
          o[k + i] =
            voll || !s
              ? (px[a + i] + px[b + i] + px[c + i] + px[d + i]) >> 2
              : (px[a + i] * px[a + 3] + px[b + i] * px[b + 3] + px[c + i] * px[c + 3] + px[d + i] * px[d + 3]) / s;
        o[k + 3] = s >> 2;
      }
    return o;
  }
  // what went up since the last look, each with some points of it that are not empty, from its foot to its tip. In Safari a piece gets lost now and then, and of a lavender nothing was to be seen (core/bild_da.js):
  // there it is looked after a moment later, and what is missing goes up once more
  const HIN = [];
  let sieht = false;
  const deckt = (a, b) => a.t === b.t && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  function merke(q) {
    const je = Math.ceil(q.h / 6); // rows a band: one point each (a piece may have come in part)
    q.P = [];
    for (let j = 0; j < q.h; j += je) {
      let da = 0,
        hell = 0;
      for (let i = j * q.w, n = min(q.h, j + je) * q.w; i < n && hell < 1020; i++) {
        const v = q.px[i * 4] + q.px[i * 4 + 1] + q.px[i * 4 + 2] + q.px[i * 4 + 3];
        if (v > hell) ((hell = v), (da = i));
      }
      if (hell > 8) q.P.push({ x: q.x + (da % q.w), y: q.y + floor(da / q.w) });
    }
    // (the place had another picture before: that one is no longer looked for)
    for (let i = HIN.length - 1; i >= 0; i--) if (deckt(HIN[i], q)) HIN.splice(i, 1);
    if (q.P.length) HIN.push(q);
  }
  async function sieh() {
    if (sieht || !HIN.length) return;
    sieht = true;
    try {
      for (let k = 0; HIN.length && k < 60; k++) {
        const L = HIN.splice(0),
          weg = new Set();
        for (const t of new Set(L.map(q => q.t)))
          for (const p of await BILDDA.fehlt(
            t,
            L.filter(q => q.t === t).flatMap(q => q.P)
          ))
            weg.add(p);
        // (something else may have come to the same place meanwhile)
        for (const q of L)
          if (q.P.some(p => weg.has(p)) && (q.mal = (q.mal || 0) + 1) < 7 && !HIN.some(o => deckt(o, q))) {
            hinauf(q);
            HIN.push(q);
            S.wieder = (S.wieder || 0) + 1;
          }
        if (weg.size) {
          mips();
          markDirty(true);
        }
      }
    } finally {
      sieht = false;
    }
  }
  function lade(t, x, y, w, h, px) {
    if (KLEIN) {
      if (w < 2 || h < 2) return;
      px = halb(px, w, h, t === TX.blattN || t === TX.karteN); // (the fourth value of the reliefs is no transparency)
      x >>= 1;
      y >>= 1;
      w >>= 1;
      h >>= 1;
    }
    const q = { t, x, y, w, h, px };
    hinauf(q);
    if (BILDDA.an) merke(q);
  }
  function hinauf({ t, x, y, w, h, px }) {
    R.initTexture(t);
    const gl = R.getContext();
    R.state.activeTexture(gl.TEXTURE0);
    R.state.bindTexture(gl.TEXTURE_2D, R.properties.get(t).__webglTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    t.userData.mips = true;
  }
  function mips() {
    const gl = R.getContext();
    for (const t of Object.values(TX))
      if (t.userData.mips) {
        t.userData.mips = false;
        R.state.bindTexture(gl.TEXTURE_2D, R.properties.get(t).__webglTexture);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
    sieh();
  }

  let mipsUm = 0;
  function mipsBald() {
    if (mipsUm) return;
    mipsUm = 1;
    Promise.resolve().then(() => {
      mipsUm = 0;
      mips();
      markDirty();
    });
  }

  // ------------------------------------------------ the shader ------------------------------------------------
  const U = {
    uAuge: { value: new THREE.Vector3(0, 1e6, 0) },
    uNah: { value: new THREE.Vector4(2, 2.4, 7, 8) },
    uBereit: { value: new Array(NA).fill(0) },
    uFrei: { value: new THREE.Vector2(0.2, 0.5) }, // m from the eye: nearer than the first nothing is drawn, from the second on everything
  };
  // the garden's wind (wetter/wx_wind.js stands further down in the load order: asked for when the shader is made, as gb_gruen_3d.js does)
  function wind() {
    const sh = { uniforms: {}, vertexShader: '#include <project_vertex>' },
      m = {};
    if (window.GRASS && GRASS.wxSway) {
      GRASS.wxSway(m);
      if (m.onBeforeCompile) m.onBeforeCompile(sh);
    }
    const q = sh.uniforms;
    return {
      wxSw: q.wxSw || { value: [0, 0, 0, 0] },
      wxSwD: q.wxSwD || { value: [1, 0] },
      wxGr: q.wxGr || { value: [0, 0] },
    };
  }
  // a band (zusatz.y: its half breadth × 10): its corners go aside, square to its axis and to the look
  const BAND = `
  vec3 stSeite = vec3( 0.0 );
  #ifdef USE_INSTANCING
    mat4 stM = modelViewMatrix * instanceMatrix, stW = modelMatrix * instanceMatrix;
  #else
    mat4 stM = modelViewMatrix, stW = modelMatrix;
  #endif
  if ( uKarte < 0.5 && zusatz.y != 0.0 ) {
    float s2 = dot( stM[ 0 ].xyz, stM[ 0 ].xyz );
    mat3 zur = transpose( mat3( stM ) );
    vec3 vd = isPerspectiveMatrix( projectionMatrix ) ? normalize( - ( zur * stM[ 3 ].xyz ) / s2 - position ) : normalize( zur * vec3( 0.0, 0.0, 1.0 ) );
    vec3 sd = cross( normal, vd );
    float sl = length( sd );
    sd = sl > 1e-4 ? sd / sl : vec3( 1.0, 0.0, 0.0 );
    stSeite = sd * zusatz.y * 0.1;
    STNORMAL
  }`;
  const KOPF_V = `attribute vec4 farbe; attribute vec4 zusatz; attribute vec4 fuss;
uniform float uKarte; uniform float uBereit[ ${NA} ];
varying vec4 vFa; varying vec4 vZu; varying vec3 vOrt; varying vec3 vNo; varying vec3 vFu;
`;
  const ORT = `
  vOrt = ( stW * vec4( transformed, 1.0 ) ).xyz; vNo = mat3( stW ) * normal;
  vFu = ( stW * vec4( position, 1.0 ) ).xyz + fuss.xyz * 2.0; // (the foot of the plant this corner belongs to: a plant changes as a whole)
  vFa = vec4( farbe.rgb * 2.0, farbe.a ); vZu = zusatz;
  if ( uKarte > 0.5 ) vZu.z = uBereit[ int( zusatz.z + 0.5 ) ];`;
  const WAHL = `uniform float uKarte; uniform vec3 uAuge; uniform vec4 uNah; uniform vec2 uFrei;
varying vec4 vFa; varying vec4 vZu; varying vec3 vOrt; varying vec3 vNo; varying vec3 vFu;
`;
  // which of the two pictures of a plant this pixel shows: the near net and the cards ask the same noise
  // (vZu.x / 0.12: how high above the plant's foot a card's pixel is – both measure to the foot, or the spike before one's eyes stood in neither)
  const WAHL_BILD = `
  { vec3 stQ = uAuge - vOrt;
    float stD = uKarte < 0.5 ? distance( uAuge, vFu ) : length( stQ + vec3( 0.0, vZu.x / 0.12, 0.0 ) ) + 0.3, stR = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), stNah = 1.0 - smoothstep( uNah.z, uNah.w, stD );
    if ( abs( vZu.w ) < 1.5 && stR >= smoothstep( uFrei.x, uFrei.y, length( stQ ) ) ) discard;
    if ( uKarte < 0.5 ) {
      float stF = 1.0 - smoothstep( uNah.x, uNah.y, stD );
      if ( abs( vZu.w ) < 1.5 && ( stR >= stNah || ( vZu.w >= 0.0 && ( vZu.z >= 0.0 ? stR >= stF : stR < stF ) ) ) ) discard;
    } else {
      float stS = abs( dot( stQ, normalize( vNo ) ) ) / length( stQ );
      if ( stR < stNah * vZu.z || stR >= ( vZu.w > 0.5 ? smoothstep( 0.66, 0.78, stS ) : smoothstep( 0.08, 0.34, stS ) ) ) discard;
    } }`;
  const WAHL_TIEFE = `
  { float stD = uKarte < 0.5 ? distance( uAuge, vFu ) : distance( uAuge, vOrt - vec3( 0.0, vZu.x / 0.12, 0.0 ) ) + 0.3;
    bool stN = stD < 0.5 * ( uNah.z + uNah.w );
    if ( uKarte < 0.5 ? ( abs( vZu.w ) < 1.5 && ( ! stN || ( vZu.w >= 0.0 && ( vZu.z >= 0.0 ) != ( stD < 0.5 * ( uNah.x + uNah.y ) ) ) ) ) : ( stN && vZu.z > 0.5 ) ) discard; }`;
  // the leaves' own light: what falls on their other side comes through, warmer and greener than it went in; deep in the plant little sky
  const LICHT = `
float stAO = 1.0, stGl = 0.4; vec3 stDurch = vec3( 0.0 );
#include <lights_physical_pars_fragment>
void RE_Direct_Staude( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  IncidentLight l = directLight; l.color *= mix( 0.5, 1.0, stAO );
  RE_Direct_Physical( l, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  reflectedLight.directDiffuse += saturate( - dot( geometryNormal, l.direction ) ) * l.color * BRDF_Lambert( stDurch );
}
#define PAV_DURCH
#undef RE_Direct
#define RE_Direct RE_Direct_Staude
`;
  function macheMat(karte, name) {
    const T = bilder(),
      m = new THREE.MeshStandardMaterial({
        map: karte ? T.karte : T.blatt,
        normalMap: karte ? T.karteN : T.blattN,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        roughness: 0.8,
        metalness: 0,
        envMapIntensity: 0.65,
      });
    m.name = name;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, wind(), { uKarte: { value: karte ? 1 : 0 } });
      sh.vertexShader =
        KOPF_V +
        'uniform vec4 wxSw; uniform vec2 wxSwD; uniform vec2 wxGr;\n' +
        sh.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            '#include <beginnormal_vertex>' +
              BAND.replace(
                'STNORMAL',
                'objectNormal = normalize( cross( sd, normal ) * 0.75 + sd * sign( zusatz.y ) * 0.8 );'
              )
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
  transformed += stSeite;
  if ( zusatz.x > 0.0 && wxGr.x > 0.0005 ) {
    vec3 wo = ( stW * vec4( transformed, 1.0 ) ).xyz;
    float al = dot( wo.xz, wxSwD ), wave = 0.62 + 0.38 * sin( wxSw.z * 1.9 - al * 0.7 ) * sin( wxSw.z * 0.73 - al * 0.23 + 1.3 );
    float b = wxGr.x * wave + wxGr.y * sin( wxSw.z * 7.3 + wo.x * 5.7 + wo.z * 4.9 );
    transformed += transpose( mat3( stW ) ) * vec3( wxSwD.x * b, - 0.25 * b * b, wxSwD.y * b ) * zusatz.x * 1.7;
  }` + ORT
          );
      sh.fragmentShader =
        WAHL +
        sh.fragmentShader
          .replace('#include <lights_physical_pars_fragment>', LICHT)
          .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + WAHL_BILD)
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
  vec4 stN = texture2D( normalMap, vNormalMapUv );
  stAO = uKarte > 0.5 ? stN.a : vFa.a; stGl = uKarte > 0.5 ? 0.3 : stN.a * min( 1.0, abs( vZu.z ) );
  diffuseColor.rgb *= vFa.rgb;
  stDurch = pow( diffuseColor.rgb, vec3( 0.82 ) ) * vec3( 0.95, 1.05, 0.5 ) * stN.b * ( uKarte > 0.5 ? 0.6 : 0.75 * min( 1.0, abs( vZu.w ) > 1.5 ? vZu.w - 2.0 : abs( vZu.w ) ) );
  #ifdef STIM_SCHNEE
  // v25-blick: under snow (render/stimmung.js) what stays green is frozen: dull, and no light comes through it – sedges shone out of the snow in the green of May
  float stGr = STIM_SCHNEE * clamp( 5.0 * ( diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) ) / ( diffuseColor.g + 0.001 ), 0.0, 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ) ) * vec3( 0.98, 1.0, 0.72 ), 0.45 * stGr ) * ( 1.0 - 0.3 * stGr ); stDurch *= 1.0 - 0.85 * STIM_SCHNEE;
  #endif`
          )
          // small in the distance the pictures' cover thins out: it is kept
          .replace(
            '#include <alphatest_fragment>',
            `{ vec2 gT = vec2( textureSize( map, 0 ) ), gX = dFdx( vMapUv * gT ), gY = dFdy( vMapUv * gT );
  diffuseColor.a *= 1.0 + 0.3 * max( 0.0, 0.5 * log2( max( dot( gX, gX ), dot( gY, gY ) ) ) ); }
  #include <alphatest_fragment>`
          )
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.95, 0.4, stGl );')
          .replace(
            '#include <normal_fragment_maps>',
            // (a card seen from behind shows the same plant: its light side stays where it is – a leaf's relief turns over)
            '{ vec3 mN = vec3( stN.xy * 2.0 - 1.0, 0.0 ); mN.z = sqrt( max( 0.03, 1.0 - dot( mN.xy, mN.xy ) ) ); if ( uKarte > 0.5 ) mN.xy *= faceDirection; normal = normalize( tbn * mN ); }'
          )
          .replace(
            '#include <aomap_fragment>',
            '#include <aomap_fragment>\n  reflectedLight.indirectDiffuse *= stAO; reflectedLight.indirectSpecular *= stAO * ( 0.2 + 0.6 * stGl ); reflectedLight.directSpecular *= 0.25 + 0.75 * stGl;'
          );
    };
    m.customProgramCacheKey = () => 'staude';
    return patchSV(m);
  }
  function macheTiefe(karte) {
    const T = bilder(),
      m = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: karte ? T.karte : T.blatt,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
      });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, { uKarte: { value: karte ? 1 : 0 } });
      sh.vertexShader =
        KOPF_V +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>' + BAND.replace('STNORMAL', '') + '\n  transformed += stSeite;' + ORT
        );
      sh.fragmentShader =
        WAHL +
        sh.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>' + WAHL_TIEFE
        );
    };
    m.customProgramCacheKey = () => 'staude-tiefe';
    return m;
  }
  const MAT = {};
  const material = () => MAT.karte || (MAT.karte = macheMat(true, 'pflanzen-karten')),
    nahMaterial = () => MAT.nah || (MAT.nah = macheMat(false, 'stauden-nah')),
    tiefe = karte => (karte ? MAT.kt || (MAT.kt = macheTiefe(true)) : MAT.nt || (MAT.nt = macheTiefe(false)));
  function netz(me) {
    me.castShadow = me.receiveShadow = true;
    me.customDepthMaterial = tiefe(true);
    return me;
  }

  // ------------------------------------------------ the kinds in the garden ------------------------------------------------
  // key (kind, and whether for today or for another day the planner shows) → { i: its number, art, soll: the day asked for, ist: the day it shows,
  // P: [{ s: place of the side picture, o: of the one from above } × 3], M: { v: { f: fine, g: coarse } }, bereit, ver }
  const ART = new Map();
  const woche = tag => max(1, min(365, floor((tag - 1) / 7) * 7 + 4));
  const kennt = art => !!SB.kennt(art);
  // places in the picture of the cards (gb_staude_platz.js)
  const BLATT = GBSTAUDEPLATZ(2048, 2048, 8),
    { platz, gib } = BLATT;
  // the places of kinds nobody shows any more
  function raeume() {
    const da = new Set(),
      jetzt = performance.now();
    for (const me of quellen()) for (const e of me.geometry.userData.stauden) da.add(e.E);
    let n = 0;
    for (const [k, E] of [...ART])
      if (!da.has(E) && jetzt - E.zuletzt > 4000 && E !== laeuft && !WARTET.includes(E)) {
        for (const p of new Set(E.P.flatMap(q => [q.s, q.o]))) gib(p);
        ART.delete(k);
        U.uBereit.value[E.i] = 0;
        NUMMERN.push(E.i);
        n++;
      }
    return n;
  }
  const NUMMERN = Array.from({ length: NA - 1 }, (_, i) => NA - 1 - i);
  const plaetze = A => BLATT.art(A.rahmen, A.bunt, RENDER.tier === 'schnell' ? SCHAERFE.karten : SCHAERFE.modelle);
  function art(id, tag, andere) {
    const kn = SB.kennt(id),
      key = kn + (andere ? '#' : '');
    if (!kn) return null; // (a kind nobody told us of: that plant is left out, not the whole bed)
    let E = ART.get(key);
    if (!E) {
      const A = SB.ARTEN[kn],
        [mx, my] = A.rahmen;
      if (BLATT.anteil() > 0.35) raeume(); // (what nobody shows any more goes first, so that the new one may be sharp)
      let P = NUMMERN.length ? plaetze(A) : null;
      if (!P && raeume()) P = plaetze(A);
      if (!P) {
        S.voll++;
        return null;
      }
      E = { key, i: NUMMERN.pop(), art: kn, A, mx, my, P, soll: 0, ist: 0, M: {}, bereit: false, ver: 0, zuletzt: 0 };
      ART.set(key, E);
      S.arten = ART.size;
    }
    E.zuletzt = performance.now();
    const w = woche(tag);
    if (E.soll !== w) {
      E.soll = w;
      auftrag(E);
    }
    return E;
  }
  // a picture of the older kind (gb_karten.js: a drawing of beete.png) on the same sheet: its place, filled once
  const ALTE = new Map();
  function altesBild(key, w, h, mache) {
    let p = ALTE.get(key);
    if (p) return p;
    p = platz(w, h);
    if (!p) {
      S.voll++;
      return null;
    }
    const [px, nx] = mache();
    lade(bilder().karte, p.x, p.y, w, h, px);
    lade(TX.karteN, p.x >> 1, p.y >> 1, w >> 1, h >> 1, nx);
    mipsBald();
    ALTE.set(key, p);
    return p;
  }

  // ------------------------------------------------ the worker ------------------------------------------------
  let W = null,
    laeuft = null;
  const WARTET = [],
    HORCHT = [],
    DA = new Set(); // cells of the leaves' picture that are on the graphics chip
  function werk() {
    if (W !== null) return W;
    W = false;
    try {
      W = new Worker(new URL('lazy/stauden.js', new URL(BASE, document.baseURI)).href, { type: 'module' });
      W.onmessage = e => antwort(e.data);
      W.onerror = e => {
        // no worker here (a page that forbids it): on the page itself, one kind after the other
        S.fehler = String((e && e.message) || 'worker');
        W = false;
        GBSTAUDEWERK.vergiss();
        const o = laeuft;
        laeuft = null;
        if (o) WARTET.unshift(o);
        weiter();
      };
    } catch (e) {
      S.fehler = String((e && e.message) || e);
    }
    return W;
  }
  function auftrag(E) {
    if (!WARTET.includes(E)) WARTET.push(E);
    S.offen = WARTET.length + (laeuft ? 1 : 0);
    weiter();
  }
  let feierabend = 0;
  function weiter() {
    clearTimeout(feierabend);
    if (laeuft) return;
    if (!WARTET.length) {
      // (V63: its picture of all the leaves takes forty megabytes. On a phone the painter goes home when nobody has ordered for a while; the next one paints what he needs himself)
      if (GERAET.leicht && W)
        feierabend = setTimeout(() => {
          if (!laeuft && !WARTET.length && W) W = W.terminate() || null;
        }, 12000);
      return;
    }
    const E = (laeuft = WARTET.shift()),
      p = E.P && E.P[0],
      o = E.nur
        ? { nur: E.nur }
        : {
            nr: E.i,
            key: E.key,
            art: E.art,
            tag: E.soll,
            w: p.s.w,
            h: p.s.h,
            ob: p.o.w,
            bunt: E.P[1].o !== p.o,
            ohne: !S.fruechte,
            halm: NAHAUF ? 0.6 : 0,
          };
    if (werk()) W.postMessage(o);
    else
      setTimeout(() => {
        try {
          antwort(GBSTAUDEWERK.mach(o));
        } catch (e) {
          antwort({ nr: o.nr, tag: o.tag, fehler: String(e) });
        }
      }, 20);
  }
  function antwort(r) {
    const E = laeuft;
    laeuft = null;
    if (E && r.fehler) {
      S.fehler = r.fehler;
      console.warn('Stauden:', E.art || E.nur, r.fehler);
    } else if (E) {
      const T = bilder();
      S.werkMs += r.ms || 0;
      for (const z of r.zellen || []) {
        lade(T.blatt, z.x, z.y, z.w, z.h, z.px);
        lade(T.blattN, z.x >> 1, z.y >> 1, z.w >> 1, z.h >> 1, z.nx);
        DA.add(z.name);
      }
      if (E.nur) mips();
      else nimm(E, r, T);
      neuGewaehlt = true;
      markDirty(true);
    }
    S.offen = WARTET.length + (laeuft ? 1 : 0);
    weiter();
    if (!laeuft && !WARTET.length) {
      waehle(true);
      for (const f of HORCHT.splice(0)) f(true);
    }
  }
  // the models and pictures of a kind have come
  function nimm(E, r, T) {
    {
      if (r.karten)
        r.karten.forEach(b => {
          const p = E.P[b.v][b.oben ? 'o' : 's'];
          lade(T.karte, p.x, p.y, b.w, b.h, b.px);
          lade(T.karteN, p.x >> 1, p.y >> 1, b.w >> 1, b.h >> 1, b.nx);
        });
      mips();
      E.M = {};
      for (const m of r.modelle || []) (E.M[m.v] = E.M[m.v] || {})[m.fein > 0.7 ? 'f' : 'g'] = m;
      E.leer = !!r.leer;
      E.ist = r.tag;
      E.ver++;
      if (!E.bereit) S.bereit++;
      E.bereit = true;
      if (E.soll !== E.ist && !WARTET.includes(E)) WARTET.push(E);
    }
  }
  const fertig = () => (laeuft || WARTET.length ? new Promise(f => HORCHT.push(f)) : Promise.resolve(true));

  // ------------------------------------------------ the cards ------------------------------------------------
  const norm = v => {
      const l = hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / l, v[1] / l, v[2] / l];
    },
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const ATTR = [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
    ['farbe', 4],
    ['zusatz', 4],
  ];
  function leereGeo() {
    const g = new THREE.BufferGeometry();
    for (const [k, n] of ATTR) g.setAttribute(k, new THREE.Float32BufferAttribute([], n));
    g.userData.stauden = [];
    g.userData.blueten = [];
    return g;
  }
  const ECKEN = [0, 1, 2, 0, 2, 3];
  function geo(liste, tag, andere = false) {
    const L = [];
    for (const p of liste) {
      const E = art(p.art, tag, andere);
      if (E) L.push([p, E]);
    }
    const n = L.length * 18,
      pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      uv = new Float32Array(n * 2),
      far = new Float32Array(n * 4),
      zus = new Float32Array(n * 4),
      ST = [],
      T = [];
    let i = 0;
    for (const [p, E] of L) {
      const s = p.s || 1,
        k = p.k | 0,
        v = floor(h01(k, 7) * 3),
        a = h01(k, 4) * 6.2832,
        // three: x, z up, −y
        c = [p.c[0], p.c[2], -p.c[1]],
        Y = p.auf ? norm([p.auf[0], p.auf[2], -p.auf[1]]) : [0, 1, 0],
        X = norm(abs(Y[1]) > 0.98 ? [cos(a), 0, sin(a)] : kreuz(Y, [cos(a), 0.3, sin(a)])),
        X2 = norm(kreuz(Y, kreuz(X, Y))),
        Z = kreuz(X2, Y),
        f = 1 + (h01(k, 5) - 0.5) * 0.16,
        w = (h01(k, 6) - 0.5) * 0.08,
        t = [f * (1 + w), f, f * (1 - w)],
        W = E.mx * s,
        H = E.my * s,
        P = E.P[v],
        i0 = i;
      for (let j = 0; j < 3; j++) {
        const q = j < 2 ? P.s : P.o,
          u0 = q.x / 2048,
          u1 = (q.x + q.w) / 2048,
          v0 = q.y / 2048,
          v1 = (q.y + q.h) / 2048,
          r = j === 1 ? [-Z[0], -Z[1], -Z[2]] : X2, // to the right in the picture
          o = j < 2 ? Y : [-Z[0], -Z[1], -Z[2]], // up in the picture
          N = kreuz(r, o),
          hoch = j < 2 ? 0 : 0.52 * E.A.hoch * s;
        for (const e of ECKEN) {
          const x = e === 0 || e === 3 ? -1 : 1,
            y = e > 1 ? 1 : 0,
            A = j < 2 ? y * H : (y * 2 - 1) * W;
          for (let m = 0; m < 3; m++) {
            pos[i * 3 + m] = c[m] + r[m] * x * W + o[m] * A + Y[m] * hoch;
            nor[i * 3 + m] = N[m];
          }
          uv[i * 2] = x < 0 ? u0 : u1;
          uv[i * 2 + 1] = y ? v1 : v0;
          for (let m = 0; m < 3; m++) far[i * 4 + m] = t[m] / 2;
          far[i * 4 + 3] = 1;
          zus[i * 4] = j < 2 && y ? 0.12 * H : 0;
          zus[i * 4 + 2] = E.i;
          zus[i * 4 + 3] = j < 2 ? 0 : 1;
          i++;
        }
      }
      ST.push({ E, v, i0, s, X: X2, Y, Z, t });
      T.push(i0, 18, p.c[0], p.c[1]);
    }
    const g = new THREE.BufferGeometry();
    [pos, nor, uv, far, zus].forEach((q, j) => g.setAttribute(ATTR[j][0], new THREE.BufferAttribute(q, ATTR[j][1])));
    g.userData.stauden = ST;
    g.userData.blueten = [];
    g.userData.stiele = T; // (gb_wiese_3d.js lege: a plant is laid on the ground at its foot, as a whole)
    return g;
  }
  // a geometry kept from before is shown again (the garden through the years keeps the beds of every month): its pictures are asked for that day;
  // false: a kind of it has given up its place, it must be built anew
  function gilt(g, tag) {
    const w = woche(tag),
      L = new Set((g.userData.stauden || []).map(e => e.E));
    for (const E of L) if (ART.get(E.key) !== E) return false;
    for (const E of L) {
      E.zuletzt = performance.now();
      if (E.soll !== w) {
        E.soll = w;
        auftrag(E);
      }
    }
    return true;
  }
  // several such geometries as one; what they carry goes along (given back: the new one – the old ones are the caller's to dispose of)
  function fuege(L) {
    if (L.length === 1) return L[0];
    const g = BufferGeometryUtils.mergeGeometries(L, false);
    if (!g) return null;
    const ST = [],
      T = [];
    let i = 0,
      alle = true;
    for (const q of L) {
      for (const e of q.userData.stauden || []) ST.push(Object.assign({}, e, { i0: e.i0 + i }));
      const t = q.userData.stiele;
      if (!t) alle = false;
      else for (let j = 0; j < t.length; j += 4) T.push(t[j] + i, t[j + 1], t[j + 2], t[j + 3]);
      i += q.attributes.position.count;
    }
    g.userData = { stauden: ST, blueten: [] };
    if (alle) g.userData.stiele = T;
    return g;
  }

  // ------------------------------------------------ the near net ------------------------------------------------
  let NETZ = null;
  const PUF = {};
  function nahNetz() {
    if (NETZ) return NETZ;
    PUF.pos = new Float32Array(NV * 3);
    PUF.nor = new Int8Array(NV * 4);
    PUF.uv = new Uint16Array(NV * 2);
    PUF.far = new Uint8Array(NV * 4);
    PUF.zus = new Int16Array(NV * 4);
    PUF.fuss = new Int8Array(NV * 4);
    PUF.idx = new Uint32Array(NI);
    // one speck under the ground keeps the programs warm (compiled with everything else while the page loads)
    PUF.pos.set([0, -60, 0, 0.01, -60, 0, 0, -60, 0.01]);
    PUF.idx.set([0, 1, 2]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(PUF.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(PUF.nor, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(PUF.uv, 2, true));
    g.setAttribute('farbe', new THREE.BufferAttribute(PUF.far, 4, true));
    g.setAttribute('zusatz', new THREE.BufferAttribute(PUF.zus, 4, true));
    g.setAttribute('fuss', new THREE.BufferAttribute(PUF.fuss, 4, true));
    g.setIndex(new THREE.BufferAttribute(PUF.idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    g.setDrawRange(0, 3);
    NETZ = new THREE.Mesh(g, nahMaterial());
    NETZ.name = 'stauden-nah';
    NETZ.customDepthMaterial = tiefe(false);
    NETZ.castShadow = NETZ.receiveShadow = true;
    NETZ.frustumCulled = false;
    NETZ.renderOrder = -5; // before the garden's ground: a dug pond's lid (gb_teich_3d.js) would cut off what stands in it
    NETZ.matrixAutoUpdate = false;
    NETZ.userData.noMerge = true;
    NETZ.raycast = () => {};
    scene.add(NETZ);
    // … and the cards' (their speck)
    const k = leereGeo();
    k.setAttribute('position', new THREE.Float32BufferAttribute([0, -60, 0, 0.01, -60, 0, 0, -60, 0.01], 3));
    k.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    k.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
    k.setAttribute('farbe', new THREE.Float32BufferAttribute(new Array(12).fill(0.5), 4));
    k.setAttribute('zusatz', new THREE.Float32BufferAttribute(new Array(12).fill(0), 4));
    const kw = netz(new THREE.Mesh(k, material()));
    kw.name = 'pflanzen-karten:warm';
    kw.frustumCulled = false;
    kw.userData.noMerge = true;
    scene.add(kw);
    return NETZ;
  }
  // the meshes with cards that are drawn: things of the draft, the planner's perennials, what others hand over (GBSTAUDE.dazu)
  const EIGENE = new Set(),
    QUELLE = new Map(); // mesh → { sig, uid, P: [{ x, y, z, M: 3 × 3, s, v, E, t }] }
  let uid = 1;
  function* quellen() {
    const G = window.GB3D;
    if (G && G.LIVE)
      for (const L of G.LIVE.values())
        if (L.group.visible && L.group.parent)
          for (const c of L.group.children) if (c.visible && c.geometry && c.geometry.userData.stauden) yield c;
    const P = window.GPLAN && GPLAN.G3 && GPLAN.G3.group;
    if (P && P.visible && P.parent)
      for (const c of P.children) if (c.visible && c.geometry && c.geometry.userData.stauden) yield c;
    for (const c of EIGENE) {
      let o = c;
      while (o && o.visible && o !== scene) o = o.parent;
      if (o === scene) yield c;
    }
  }
  const _v = new THREE.Vector3();
  function lies(me, Q) {
    // where its plants stand now: the feet of their cards (a bed follows the ground, a dragged thing the hand)
    const p = me.geometry.attributes.position,
      e = me.matrixWorld.elements,
      B = [];
    Q.P = [];
    for (const r of me.geometry.userData.stauden) {
      const i = r.i0;
      _v.set((p.getX(i) + p.getX(i + 1)) / 2, (p.getY(i) + p.getY(i + 1)) / 2, (p.getZ(i) + p.getZ(i + 1)) / 2);
      const lx = _v.x,
        ly = _v.y,
        lz = _v.z,
        dr = q => [
          e[0] * q[0] + e[4] * q[1] + e[8] * q[2],
          e[1] * q[0] + e[5] * q[1] + e[9] * q[2],
          e[2] * q[0] + e[6] * q[1] + e[10] * q[2],
        ];
      _v.applyMatrix4(me.matrixWorld);
      Q.P.push({ x: _v.x, y: _v.y, z: _v.z, X: dr(r.X), Y: dr(r.Y), Z: dr(r.Z), s: r.s, v: r.v, E: r.E, t: r.t });
      const M = r.E.M[r.v] && r.E.M[r.v].f;
      if (M && M.blueten)
        M.blueten.slice(0, 24).forEach(b => {
          const o = j => [lx, ly, lz][j] + (r.X[j] * b.x + r.Y[j] * b.y + r.Z[j] * b.z) * r.s,
            n = j => r.X[j] * b.n[0] + r.Y[j] * b.n[1] + r.Z[j] * b.n[2];
          B.push({ x: o(0), y: o(1), z: o(2), n: [n(0), n(1), n(2)], r: b.r * r.s, art: r.E.art });
        });
    }
    me.geometry.userData.blueten = B;
  }
  let stand = 0; // sum of the kinds' versions: new models → everything read again
  function pruefeQuellen() {
    let neu = false,
      n = 0,
      st = 0;
    for (const E of ART.values()) st += E.ver;
    const alles = st !== stand;
    stand = st;
    const da = new Set();
    for (const me of quellen()) {
      const e = me.matrixWorld.elements,
        sig =
          me.geometry.id +
          '|' +
          me.geometry.attributes.position.version +
          '|' +
          e[12].toFixed(3) +
          '|' +
          e[13].toFixed(3) +
          '|' +
          e[14].toFixed(3) +
          '|' +
          e[0].toFixed(4) +
          '|' +
          e[2].toFixed(4);
      let Q = QUELLE.get(me);
      if (!Q) QUELLE.set(me, (Q = { sig: '', uid: 0, P: [] }));
      if (Q.sig !== sig || alles) {
        // (new models alone: the places stay, only the plants of that kind are written anew – their version is part of their key)
        if (Q.sig !== sig) Q.uid = uid++;
        Q.sig = sig;
        lies(me, Q);
        neu = true;
      }
      da.add(me);
      n++;
    }
    if (n !== QUELLE.size)
      for (const me of [...QUELLE.keys()])
        if (!da.has(me)) {
          QUELLE.delete(me);
          neu = true;
        }
    return neu;
  }
  // what is in the net: key → { v0, nv, i0, ni, tris }
  const DRIN = new Map(),
    LUECKE = []; // [{ v0, nv, i0, ni }]
  let endeV = 3,
    endeI = 3,
    neuGewaehlt = true;
  function raus(k) {
    const q = DRIN.get(k);
    DRIN.delete(k);
    PUF.idx.fill(0, q.i0, q.i0 + q.ni);
    NETZ.geometry.index.addUpdateRange(q.i0, q.ni);
    NETZ.geometry.index.needsUpdate = true;
    LUECKE.push(q);
  }
  function rein(k, p, M, art3) {
    let q = null,
      b = -1;
    LUECKE.forEach((l, i) => {
      if (l.nv >= M.n && l.ni >= M.idx.length && (b < 0 || l.nv < LUECKE[b].nv)) b = i;
    });
    if (b >= 0) q = LUECKE.splice(b, 1)[0];
    else if (endeV + M.n <= NV && endeI + M.idx.length <= NI) {
      q = { v0: endeV, nv: M.n, i0: endeI, ni: M.idx.length };
      endeV += M.n;
      endeI += M.idx.length;
    } else return false;
    schreib(q, p, M, art3);
    DRIN.set(k, Object.assign(q, { tris: M.tris }));
    return true;
  }
  // one plant's corners at its place; art3: 0 the fine model, 1 the coarse one, 2 either (the other is missing)
  function schreib(q, p, M, art3) {
    const { pos, nor, uv, far, zus, fuss, idx } = PUF,
      f8 = v => max(-127, min(127, round(v * 63.5))),
      { X, Y, Z, s, t } = p,
      n = M.n;
    for (let i = 0, o = q.v0; i < n; i++, o++) {
      const a = M.pos[i * 3] * s,
        b = M.pos[i * 3 + 1] * s,
        c = M.pos[i * 3 + 2] * s,
        e = M.nor[i * 3] * 127,
        f = M.nor[i * 3 + 1] * 127,
        g = M.nor[i * 3 + 2] * 127;
      pos[o * 3] = p.x + X[0] * a + Y[0] * b + Z[0] * c;
      pos[o * 3 + 1] = p.y + X[1] * a + Y[1] * b + Z[1] * c;
      pos[o * 3 + 2] = p.z + X[2] * a + Y[2] * b + Z[2] * c;
      fuss[o * 4] = f8(p.x - pos[o * 3]);
      fuss[o * 4 + 1] = f8(p.y - pos[o * 3 + 1]);
      fuss[o * 4 + 2] = f8(p.z - pos[o * 3 + 2]);
      nor[o * 4] = X[0] * e + Y[0] * f + Z[0] * g;
      nor[o * 4 + 1] = X[1] * e + Y[1] * f + Z[1] * g;
      nor[o * 4 + 2] = X[2] * e + Y[2] * f + Z[2] * g;
      uv[o * 2] = M.uv[i * 2] * 65535;
      uv[o * 2 + 1] = M.uv[i * 2 + 1] * 65535;
      for (let j = 0; j < 3; j++) far[o * 4 + j] = min(255, M.far[i * 4 + j] * t[j] * 127.5);
      far[o * 4 + 3] = M.far[i * 4 + 3] * 255;
      zus[o * 4] = min(1, M.zus[i * 4] * s) * 32767;
      zus[o * 4 + 1] = max(-1, min(1, M.zus[i * 4 + 1] * s * 10)) * 32767;
      zus[o * 4 + 2] = (art3 === 1 ? -1 : 1) * (0.02 + 0.98 * min(1, M.zus[i * 4 + 2])) * 32767;
      zus[o * 4 + 3] = (art3 === 2 ? -1 : 1) * (0.02 + 0.98 * min(1, M.zus[i * 4 + 3])) * 32767;
    }
    const ix = M.idx,
      ni = ix.length;
    for (let i = 0; i < ni; i++) idx[q.i0 + i] = ix[i] + q.v0;
    if (q.ni > ni) idx.fill(0, q.i0 + ni, q.i0 + q.ni);
    const G = NETZ.geometry;
    for (const k of ['position', 'normal', 'uv', 'farbe', 'zusatz', 'fuss']) {
      const at = G.attributes[k];
      at.addUpdateRange(q.v0 * at.itemSize, n * at.itemSize);
      at.needsUpdate = true;
    }
    G.index.addUpdateRange(q.i0, q.ni);
    G.index.needsUpdate = true;
  }
  // the two bands of noise: open while the eye moves (a plant changes softly), closed while it rests (no dots in the still picture)
  let BAND4 = [0, 0.001, 0, 0.001],
    offenK = 0;
  function baender() {
    const [a, b, c, d] = BAND4,
      k = max(0.004, offenK);
    U.uNah.value.set(
      (a + b) / 2 - ((b - a) / 2) * k,
      (a + b) / 2 + ((b - a) / 2) * k,
      (c + d) / 2 - ((d - c) / 2) * k,
      (c + d) / 2 + ((d - c) / 2) * k
    );
  }
  const ORT0 = new THREE.Vector3(1e9, 0, 0);
  let tierWar = '',
    schattenUm = 0;
  function waehle(sofort) {
    const w = S.an ? WEITE[RENDER.tier] || null : null,
      c = cam.position;
    if (tierWar !== RENDER.tier + S.an) {
      tierWar = RENDER.tier + S.an;
      neuGewaehlt = true;
    }
    if (!NETZ) {
      if (!ART.size && !sofort) return;
      nahNetz();
    }
    const neu = pruefeQuellen();
    if (!neu && !neuGewaehlt && !sofort && c.distanceToSquared(ORT0) < 0.16) return;
    neuGewaehlt = false;
    ORT0.copy(c);
    const t0 = performance.now(),
      L = [];
    if (w)
      for (const Q of QUELLE.values())
        for (let i = 0; i < Q.P.length; i++) {
          const p = Q.P[i];
          if (!p.E.bereit) continue;
          const dx = p.x - c.x,
            dy = p.y - c.y,
            dz = p.z - c.z,
            d = sqrt(dx * dx + dy * dy + dz * dz);
          if (d < w[3] + 1) L.push([d, p, Q.uid + ':' + i + ':' + p.E.ver]);
        }
    L.sort((a, b) => a[0] - b[0]);
    // the nearest first, until the net is full; the noise band moves in to where it ends
    const soll = new Map();
    let tris = 0,
      grenze = w ? w[3] : 0;
    for (const [d, p, k] of L) {
      const M = p.E.M[p.v];
      if (!M) continue;
      const f = M.f || M.g,
        g = M.g || M.f,
        nah = w[0] > 0 && d < w[1] + 0.8,
        weit = d > w[0] - 0.8,
        m = (nah ? f.tris : 0) + (weit ? g.tris : 0);
      if (tris + m > TRIS[RENDER.tier]) {
        grenze = min(grenze, max(1.2, d - 0.6));
        break;
      }
      tris += m;
      if (nah) soll.set(k + ':f', [p, f, weit ? 0 : 2]);
      if (weit) soll.set(k + ':g', [p, g, nah ? 1 : 2]);
    }
    let anders = 0;
    for (const k of [...DRIN.keys()])
      if (!soll.has(k)) {
        raus(k);
        anders++;
      }
    for (const [k, [p, M, a]] of soll)
      if (!DRIN.has(k)) {
        if (!rein(k + '', p, M, a)) {
          // full of holes: everything anew
          DRIN.clear();
          LUECKE.length = 0;
          endeV = endeI = 3;
          for (const [k2, [p2, M2, a2]] of soll) rein(k2, p2, M2, a2);
          PUF.idx.fill(0, endeI);
          for (const at of [...Object.values(NETZ.geometry.attributes), NETZ.geometry.index]) {
            at.clearUpdateRanges();
            at.needsUpdate = true;
          }
          anders++;
          break;
        }
        anders++;
      }
    NETZ.geometry.setDrawRange(0, endeI);
    BAND4 = w
      ? [min(w[0], grenze - 0.2), min(w[1], grenze), max(0.6, min(w[2], grenze - 1)), grenze]
      : [0, 0.001, 0, 0.001];
    baender();
    for (const E of ART.values()) U.uBereit.value[E.i] = w && E.bereit ? 1 : 0;
    S.nah = L.length;
    S.tris = tris;
    S.ecken = endeV;
    S.wahlen++;
    S.ms = +(performance.now() - t0).toFixed(2);
    S.msMax = max(S.msMax, S.ms);
    if (anders) {
      schattenUm = performance.now() + 350;
      markDirty();
    }
  }
  // the garden's batches (gb_buendel.js) draw with our material but not with our shadow: handed on to them here
  function buendelTiefe() {
    const B = window.GBBUENDEL;
    if (B && B.ROOT && MAT.karte)
      for (const c of B.ROOT.children)
        if (c.material === MAT.karte && !c.customDepthMaterial) c.customDepthMaterial = tiefe(true);
  }
  // before every picture: where the eye is; by steps what is near
  const vor = scene.onBeforeRender;
  scene.onBeforeRender = function (r, sc, c, rt) {
    if (vor) vor.call(this, r, sc, c, rt);
    if (!ART.size) return;
    U.uAuge.value.copy(cam.position);
    // V64: right before the eye a stalk of grass was a brown post across half the picture. Seen from behind the figure the camera goes through beds nobody walks through: there more of it opens
    const hinten = window.CAM3 && window.CAM3.want && P.mode === 'walk';
    U.uFrei.value.set(hinten ? 0.7 : 0.2, hinten ? 1.7 : 0.5);
    try {
      waehle(false);
      buendelTiefe();
    } catch (e) {
      if (!S.fehler) console.warn('Stauden', e);
      S.fehler = String((e && e.stack) || e);
    }
  };
  // the sun's shadow of the near plants once the eye rests (a new map costs a frame: never while walking)
  const RUHE = new THREE.Vector3();
  let bewegt = -1e9;
  KERN.tick(dt => {
    if (!ART.size) return;
    const jetzt = performance.now();
    if (cam.position.distanceToSquared(RUHE) > 1e-4) {
      RUHE.copy(cam.position);
      bewegt = jetzt;
    }
    const auf = jetzt - bewegt < 180;
    if (offenK !== (auf ? 1 : 0)) {
      offenK = auf ? 1 : max(0, offenK - (dt || 0.016) / 0.3);
      baender();
      if (S.nah) markDirty();
    }
    if (!schattenUm) return;
    if (auf) schattenUm = max(schattenUm, jetzt + 250);
    if (jetzt > schattenUm) {
      schattenUm = 0;
      markDirty(true);
    }
  }, 'gbau/gb_staude:schatten');

  // ------------------------------------------------ cut stalks ------------------------------------------------
  // a model as a geometry of its own (a bunch in a vase, what is harvested): the near material, no cards
  function alsGeo(M) {
    const g = new THREE.BufferGeometry(),
      n = M.n,
      far = new Float32Array(n * 4),
      zus = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) far[i * 4 + j] = M.far[i * 4 + j] / 2;
      far[i * 4 + 3] = M.far[i * 4 + 3];
      zus[i * 4 + 1] = M.zus[i * 4 + 1] * 10;
      zus[i * 4 + 2] = 0.02 + 0.98 * min(1, M.zus[i * 4 + 2]);
      zus[i * 4 + 3] = 2 + min(1, M.zus[i * 4 + 3]); // (2 …: always drawn, wherever the eye is)
    }
    g.setAttribute('position', new THREE.BufferAttribute(M.pos.slice(), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(M.nor.slice(), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(M.uv.slice(), 2));
    g.setAttribute('farbe', new THREE.BufferAttribute(far, 4));
    g.setAttribute('zusatz', new THREE.BufferAttribute(zus, 4));
    g.setIndex(new THREE.BufferAttribute(M.idx.slice(), 1));
    g.userData.blueten = M.blueten.map(b => Object.assign({}, b));
    return g;
  }
  // a cut stalk; its pictures come with the next answer of the worker if they are not there yet
  function stiel(art, k = 0, o = {}) {
    const M = SB.stiel(art, k, o.l || 0);
    if (!M) return null;
    nahNetz();
    const fehlt = M.zellen.filter(z => !DA.has(z));
    if (fehlt.length) auftrag({ nur: fehlt });
    const geo = alsGeo(M);
    for (const b of geo.userData.blueten) b.art = art;
    return { geo, mat: nahMaterial(), l: M.hoch, blueten: geo.userData.blueten };
  }
  return {
    S,
    U,
    kennt,
    stiel,
    STIELE: SB.STIELE,
    geo,
    fuege,
    gilt,
    netz,
    material,
    nahMaterial,
    tiefe,
    fertig,
    waehle,
    leereGeo,
    alsGeo,
    dazu: me => EIGENE.add(me),
    weg: me => EIGENE.delete(me),
    ART,
    TX,
    lade,
    mips,
    bilder,
    altesBild,
    netzBereit: nahNetz,
    // whoever hangs up fruit to pick (natur-ernte) takes the painted ones off the plants: tomatoes, beans, pumpkins, strawberries
    fruechte(an) {
      if (S.fruechte === !!an) return;
      S.fruechte = !!an;
      for (const E of ART.values()) if (E.A.frucht) auftrag(E);
    },
    get netzNah() {
      return NETZ;
    },
    schalte(an) {
      S.an = !!an;
      neuGewaehlt = true;
      markDirty(true);
      return S.an;
    },
  };
})();
window.GBSTAUDE = GBSTAUDE;
