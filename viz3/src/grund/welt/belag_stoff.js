// ===================== planer: what today's ways, yards and terraces are made of (BELAGSTOFF) =====================
// One material, one program for all of it. The kind of each triangle comes with its corners (belag_rein.js ARTEN). Slabs and paving stones are reckoned: rows in half bond, joints with
// soil and a little moss, every stone with a tone of its own, worn edges; seen from far they melt into their mean. Gravel, chippings, soil: the photo's grain at two sizes that take
// turns, and an edge that frays – the nearer to it, the higher a grain has to stand to be left. All grain comes from the ground's own array of photos (core/detail.js), nothing is loaded.
//   BELAGSTOFF.stoff() → the material (one)
import * as THREE from 'three';
import { patchSV, TEXMAN } from '../../core/assets.js';
import { DETAIL } from '../../core/detail.js';
import { STRASSENHAUT } from '../bau/bau_strasse_glsl.js';
export const BELAGSTOFF = (() => {
  const f = v => v.toFixed(4),
    kachel = (n, k) => f(1 / (((TEXMAN[n] && TEXMAN[n].tile && TEXMAN[n].tile[0]) || 2) * k)),
    schicht = n => `${DETAIL.L[n]}.0`;
  const KOPF = `
uniform highp sampler2DArray tDet; varying vec4 vBe; varying vec3 vBeT; float beHoe = 0.0;
float beH( vec2 p ) { vec3 a = fract( vec3( p.xyx ) * 0.1031 ); a += dot( a, a.yzx + 33.33 ); return fract( ( a.x + a.y ) * a.z ); }
float beN( vec2 p ) { vec2 i = floor( p ), u = fract( p ); u = u * u * ( 3.0 - 2.0 * u );
  return mix( mix( beH( i ), beH( i + vec2( 1.0, 0.0 ) ), u.x ), mix( beH( i + vec2( 0.0, 1.0 ) ), beH( i + vec2( 1.0, 1.0 ) ), u.x ), u.y ); }
const mat2 beA = mat2( 0.8, -0.6, 0.6, 0.8 ), beB = mat2( 0.6, 0.8, -0.8, 0.6 );
// the photo of a layer over its own mean: 1 where it is as light as all of it
vec3 beKorn( vec2 u, float s, vec2 dx, vec2 dy ) { return textureGrad( tDet, vec3( u, s ), dx, dy ).rgb / max( textureLod( tDet, vec3( 0.5, 0.5, s ), 12.0 ).rgb, vec3( 0.015 ) ); }
${STRASSENHAUT('be')}`;
  const FARBE = `{
  vec2 q = vBe.xy; float art = floor( vBe.z + 0.01 ); bool lose = art > 3.5 && art < 8.5, teer = art > 1.5 && art < 2.5;
  float fw = length( fwidth( q ) ), n1 = beN( q * 0.31 + 2.1 ), n2 = beN( beA * q * 1.7 ), n3 = beN( beB * q * 0.07 );
  // which photo gives the grain, how large, how much of it
  float s = ${schicht('gravel')}, k = ${kachel('gravel', 0.8)}, kraft = 1.0; vec3 ton = vec3( 0.34, 0.31, 0.255 );
  if ( art < 0.5 ) { s = ${schicht('asphalt')}; k = ${kachel('asphalt', 0.5)}; kraft = 0.5; ton = vec3( 0.33, 0.305, 0.262 ); }
  else if ( art < 1.5 ) { s = ${schicht('asphalt')}; k = ${kachel('asphalt', 0.4)}; kraft = 0.5; ton = vec3( 0.25, 0.222, 0.192 ); }
  else if ( art < 2.5 ) { s = ${schicht('asphalt')}; k = ${kachel('asphalt', 0.6)}; ton = vec3( 0.118, 0.116, 0.112 ); }
  else if ( art < 3.5 ) { s = ${schicht('asphalt')}; k = ${kachel('asphalt', 0.4)}; kraft = 0.45; ton = vec3( 0.32, 0.305, 0.275 ); }
  else if ( art > 4.5 && art < 5.5 ) { k = ${kachel('gravel', 0.5)}; ton = vec3( 0.2, 0.197, 0.19 ); }
  else if ( art > 5.5 && art < 6.5 ) { k = ${kachel('gravel', 0.45)}; kraft = 0.7; ton = vec3( 0.098, 0.068, 0.043 ); }
  else if ( art > 6.5 && art < 7.5 ) { s = ${schicht('forestfloor')}; k = ${kachel('forestfloor', 0.6)}; kraft = 0.9; ton = vec3( 0.11, 0.07, 0.042 ); }
  else if ( art > 7.5 && art < 8.5 ) { s = ${schicht('asphalt')}; k = ${kachel('asphalt', 0.3)}; kraft = 0.35; ton = vec3( 0.48, 0.385, 0.25 ); }
  else if ( art > 8.5 ) { s = ${schicht('asphalt')}; k = ${kachel('asphalt', 0.4)}; kraft = 0.3; ton = vec3( 0.2, 0.145, 0.095 ); }
  vec3 c = vec3( 1.0 ); float fuge = 0.0, hoch = 0.5;
  if ( art < 1.5 || ( art > 2.5 && art < 3.5 ) || art > 8.5 ) {
    // stones in half bond: x, y their size, z half a joint. Kerbs lie one behind the other, a metre each; boards are long and have no bond
    vec3 v = art < 0.5 ? vec3( 0.55, 0.4, 0.004 ) : art < 1.5 ? vec3( 0.2, 0.1, 0.0032 ) : art < 3.5 ? vec3( 1.0, 4.0, 0.004 ) : vec3( 3.1, 0.1111, 0.003 );
    vec2 p = art > 2.5 && art < 3.5 ? vec2( q.x, 2.0 ) : q;
    float zeile = floor( p.y / v.y ), x = p.x / v.x + 0.5 * mod( zeile, 2.0 ) + 0.03 * beH( vec2( zeile, 3.1 ) );
    vec2 id = vec2( floor( x ), zeile ), r = vec2( fract( x ) * v.x, p.y - zeile * v.y ); r = 0.5 * v.xy - abs( r - 0.5 * v.xy );
    float nah = 1.0 - smoothstep( v.y * 0.35, v.y, fw ), rand = min( r.x, r.y ), w = max( 0.9 * fw, 0.0025 );
    fuge = mix( 2.0 * v.z / v.y + 2.0 * v.z / v.x, ( 1.0 - smoothstep( v.z, v.z + w, rand ) ) * min( 1.0, v.z * 3.2 / ( v.z * 1.6 + w ) ), nah );
    float st = art < 0.5 ? 0.13 : art < 1.5 ? 0.2 : 0.1;
    c *= mix( 1.0, 1.0 - st + 2.0 * st * beH( id ), nah ) * mix( vec3( 1.0 ), vec3( 1.05, 1.0, 0.94 ), ( beH( id + 7.7 ) - 0.3 ) * nah );
    // worn round towards the joint, not all at one height
    beHoe = nah * ( -0.0035 * ( 1.0 - smoothstep( v.z, v.z * 3.4, rand ) ) + 0.0014 * beH( id + 3.7 ) );
    q += 0.37 * id * nah;
  }
  vec2 u = q * k, u2 = vec2( - u.y, u.x ) * 0.71 + 0.37, dx = dFdx( vBe.xy ) * k, dy = dFdy( vBe.xy ) * k;
  vec3 g = beKorn( u, s, dx, dy );
  if ( lose || teer ) { vec3 g2 = beKorn( u2, s, vec2( - dx.y, dx.x ) * 0.71, vec2( - dy.y, dy.x ) * 0.71 ); g = mix( g, g2, smoothstep( 0.42, 0.6, beN( vBe.xy * 0.9 + 1.7 ) + ( g2.g - g.g ) * 0.2 ) ); }
  float hell = dot( g, vec3( 0.3, 0.59, 0.11 ) );
  hoch = clamp( 0.5 + 0.55 * ( hell - 1.0 ), 0.0, 1.0 );
  c *= ton * ( teer ? vec3( 1.0 ) : vBeT ) * mix( vec3( 1.0 ), mix( vec3( hell ), g, 0.6 ), kraft );
  float nahK = 1.0 - smoothstep( 0.004, 0.03, fw );
  beHoe += nahK * ( lose ? 0.007 : 0.0012 ) * kraft * ( hoch - 0.5 );
  // slow patches: washed pale here, damp and dark there
  float gang = teer ? 0.08 : 0.17; c *= mix( 1.0 - gang, 1.0 + gang, 0.45 * n1 + 0.3 * n2 + 0.25 * n3 );
  if ( teer ) c = beStrasse( c, vBe.xy, vBeT, fw );   // (where on the road one is comes in place of the tone)
  if ( lose ) {
    float saum = art > 5.5 && art < 6.5 ? 0.3 : 0.24, n4 = mix( beN( beB * vBe.xy * 11.0 ), 0.5, smoothstep( 0.03, 0.1, fw ) ), n5 = mix( beN( beA * vBe.xy * 3.9 ), 0.5, smoothstep( 0.08, 0.3, fw ) );
    float rein = vBe.w + ( ( n1 - 0.5 ) * 0.5 + ( n5 - 0.5 ) * 0.42 + ( n4 - 0.5 ) * 0.2 ) * saum, duenn = 1.0 - smoothstep( 0.0, saum, rein );
    if ( duenn > 0.0 && hoch < duenn * 1.04 - 0.03 ) discard;
    // humus and moss between the grains at the side; the middle, where one walks, is lighter
    c = mix( c, vec3( 0.075, 0.085, 0.03 ), 0.65 * smoothstep( 0.0, 0.9, duenn + 0.35 * ( n5 - 0.5 ) ) * ( 1.0 - 0.7 * hoch ) );
    c *= mix( 1.0, 1.08, smoothstep( 0.25, 0.5, vBe.w ) );
  }
  // joints: soil, in the damp places moss
  c = mix( c, mix( vec3( 0.06, 0.053, 0.042 ), vec3( 0.062, 0.08, 0.026 ), smoothstep( 0.45, 0.7, n1 + 0.4 * ( n2 - 0.5 ) ) ), 0.86 * fuge );
  diffuseColor.rgb *= c;
}`;
  const LAGE = `{ vec3 bx = dFdx( vViewPosition ), by = dFdy( vViewPosition ), r1 = cross( normal, by ), r2 = cross( bx, normal );
  float bd = dot( bx, r1 ); vec3 bg = sign( bd ) * ( dFdx( beHoe ) * r1 + dFdy( beHoe ) * r2 ); normal = normalize( abs( bd ) * normal + bg ); }`;
  // nearer to the eye, in depth alone: as many pixels' slope of the ground as the factor says (a plan without perspective needs none). What lies over another has the higher one (belag_rein.js REIHE)
  const NAH = `#include <project_vertex>
 { float c = abs( dot( normalize( mvPosition.xyz ), viewMatrix[ 1 ].xyz ) ), rang = fract( aBe.z + 0.001 ) * 25.0;
   gl_Position.z -= projectionMatrix[ 2 ][ 3 ] * projectionMatrix[ 3 ][ 2 ] * ( 1.3 + 0.03 * rang ) * 0.002 / projectionMatrix[ 1 ][ 1 ] * sqrt( 1.0 - min( c * c, 1.0 ) ) / max( c, 0.02 ); }`;
  let M = null;
  function stoff() {
    if (M) return M;
    M = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, envMapIntensity: 0.8 });
    M.name = 'belag';
    // over the ground, under what is planned (gbau/gb_weg3d.js: −2, −4). The factor, 1.3 to 1.9, is reckoned in NAH: a graphics card takes it times the slope of each triangle, and of a small one
    // it knows that only roughly. A car park and the way onto it, millimetres apart, flickered through one another from a hundred metres (1.1.2027)
    M.polygonOffset = true;
    M.polygonOffsetFactor = 0;
    M.polygonOffsetUnits = -3;
    M.onBeforeCompile = sh => {
      sh.uniforms.tDet = DETAIL.U; // (U: the photos come after the first picture, grund/tempo)
      sh.vertexShader = 'attribute vec4 aBe; attribute vec3 aBeT; varying vec4 vBe; varying vec3 vBeT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBe = aBe; vBeT = aBeT;').replace('#include <project_vertex>', NAH); // prettier-ignore
      sh.fragmentShader = KOPF + sh.fragmentShader.replace('#include <map_fragment>', FARBE).replace('#include <normal_fragment_maps>', LAGE); // prettier-ignore
    };
    M.customProgramCacheKey = () => 'wegflur-heute'; // (white under snow like the ways of the draft, wetter/wx_boden.js)
    return patchSV(M);
  }
  return { stoff };
})();
