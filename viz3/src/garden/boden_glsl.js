// ===================== natur-boden: the lawn's colour, one text for the ground's shader and the blades' (BODENGLSL) =====================
// The ground (garden/env.js) and the blades standing on it (bewuchs/bw_halm.js) were coloured by two tables: yellow-green carpet, blue-green
// hairs – and a ring where the blades ended. Now both ask the same function for the lawn's colour at a place: dry or lush, a patch of clover,
// moss in the shade, trodden, bare. What is where says the map of garden/boden_rein.js (one picture of 1024², in the place of the old picture
// of the litter under the trees: not one texture more in the ground's shader); the small things (clover, tufts, edges of bare soil) come from
// noise, so nothing repeats and no edge is a pixel's.
//   BODENGLSL.U      the uniforms: uBoT the map, uBoB its place, uBoJ the season (x fallen leaves 0–1, y how dry the summer has made it, w how far from summer, garden/boden_jahr.js;
//                   z how strongly one sees from above what was not mown, 0 but in the planner: SITE.wieseHoch, garden/boden_echt.js)
//   BODENGLSL.TEXT   the functions (names bo…); needs highp
//   BODENGLSL.setze(A, kasten)   a new map (garden/boden_echt.js)
import * as THREE from 'three';
export const BODENGLSL = (() => {
  const N = 1024;
  const leer = () => {
    const A = new Uint8Array(4 * N * N);
    for (let i = 3; i < A.length; i += 4) A[i] = 128;
    return A;
  };
  const tex = new THREE.DataTexture(leer(), N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const U = {
    uBoT: { value: tex },
    uBoB: { value: new THREE.Vector4(-50, -50, 0.01, 0) },
    uBoJ: { value: new THREE.Vector4(0, 0.6, 0, 0) },
    uBoR: { value: new THREE.Vector4(0, 1, 0, 0) }, // v25-blick: the turf round the camera (bewuchs/bw_halm.js): full to x, gone at y (m), z: there
  };
  function setze(A, k) {
    tex.image.data = A; // (V63: the very map, no second copy of it – every round makes a new one)
    tex.needsUpdate = true;
    U.uBoB.value.set(k.x0, k.y0, 1 / k.s, 0);
  }
  // the lawn as it mostly is (linear): what boTon changes from
  const BASIS = 'vec3( 0.134, 0.188, 0.033 )';
  const TEXT = `uniform highp sampler2D uBoT; uniform highp vec4 uBoB, uBoJ, uBoR;
float boH( vec2 p ) { vec3 a = fract( vec3( p.xyx ) * 0.1031 ); a += dot( a, a.yzx + 33.33 ); return fract( ( a.x + a.y ) * a.z ); }
float boN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( boH( i ), boH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( boH( i + vec2( 0.0, 1.0 ) ), boH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
// the lawn at q (metres, y north), M the map there. z: x clover, y bare soil, z moss; n: the noises (0.23, 1.1, 4.3 cells per metre)
vec3 boTon( vec2 q, vec4 M, out vec3 z, out vec3 n ) {
  n = vec3( boN( q * 0.23 + 3.7 ), boN( mat2( 0.8, -0.6, 0.6, 0.8 ) * q * 1.1 ), boN( mat2( 0.6, 0.8, -0.8, 0.6 ) * q * 4.3 ) );
  float f = ( M.a - 0.502 ) * 2.0 + ( n.y - 0.5 ) * 0.5, trocken = clamp( - f, 0.0, 1.0 ) * uBoJ.y, feucht = clamp( f, 0.0, 1.0 );
  vec3 c = ${BASIS};
  c = mix( c, vec3( 0.222, 0.206, 0.066 ), 0.85 * trocken );
  c = mix( c, vec3( 0.066, 0.120, 0.020 ), 0.75 * feucht );
  // clover in patches of a metre or two, ragged at their edge, less where it is worn or in deep shade
  // (v25-blick: smaller, softer at the edge, hardly bluer than the grass – from above the lawn wore a soldier's jacket)
  z.x = smoothstep( 0.54, 0.74, 0.42 * n.x + 0.4 * n.y + 0.18 * n.z + 0.05 ) * ( 1.0 - M.g ) * ( 1.0 - 0.8 * M.r );
  c = mix( c, vec3( 0.088, 0.152, 0.033 ), 0.6 * z.x );
  // moss where it stays damp under trees and north of a wall
  z.z = smoothstep( 0.35, 0.8, feucht ) * smoothstep( 0.42, 0.62, 0.6 * n.y + 0.4 * n.z );
  c = mix( c, vec3( 0.135, 0.165, 0.028 ), 0.6 * z.z );
  // trodden: thin and straw-pale, in the middle the soil shows
  float g = M.g + ( 0.45 * n.y + 0.55 * n.z - 0.5 ) * 0.55 * smoothstep( 0.04, 0.3, M.g );
  c = mix( c, vec3( 0.226, 0.202, 0.082 ), 0.8 * smoothstep( 0.1, 0.62, g ) );
  z.y = smoothstep( 0.52, 0.88, g );
  // tall tufts: a fuller, darker green
  c = mix( c, vec3( 0.082, 0.138, 0.022 ), 0.6 * M.b * ( 1.0 - z.y ) );
  // v25-blick: no two hands' breadths of a sward stand alike – denser and thinner, a little yellower where it is light: seen from above it was one coat of paint
  c *= mix( vec3( 0.87, 0.9, 0.86 ), vec3( 1.14, 1.1, 1.05 ), smoothstep( 0.15, 0.85, 0.45 * n.y + 0.55 * n.z ) );
  return c;
}
vec4 boKarte( vec2 q ) { return texture( uBoT, ( q - uBoB.xy ) * uBoB.z ); }
`;
  // … and only for the ground: fallen leaves, each its own (a cell of the grid holds one or none, turned and bent its own way); further away
  // than one could tell them apart their share of the colour. fw: a pixel's footprint (m)
  const LAUB = `vec4 boBlatt( vec2 q, float c, float m, float fw ) {
  vec2 p = q / c, i = floor( p ), f = fract( p ) - 0.5;
  float a = boH( i + 7.1 ), b = boH( i.yx + 19.7 ), w = boH( i + 41.3 ) * 6.2832;
  vec2 o = f - 0.36 * vec2( a - 0.5, b - 0.5 ), d = mat2( cos( w ), - sin( w ), sin( w ), cos( w ) ) * o;
  d.y += 1.3 * ( b - 0.5 ) * d.x * d.x;
  float e = length( vec2( d.x / 0.34, d.y / ( 0.34 * mix( 0.45, 0.8, a ) * ( 1.0 - 0.9 * d.x ) ) ) );
  float da = step( boH( i + 3.3 ), m ), k = da * ( 1.0 - smoothstep( 0.8, 1.0 + fw / c, e ) );
  vec3 t = mix( vec3( 0.36, 0.2, 0.035 ), vec3( 0.17, 0.075, 0.025 ), boH( i + 11.9 ) );
  t = mix( t, vec3( 0.42, 0.3, 0.06 ), step( 0.72, boH( i.yx + 2.7 ) ) ) * ( 0.75 + 0.5 * a );
  t *= 1.0 - 0.35 * ( 1.0 - smoothstep( 0.0, 0.05, abs( d.y ) ) );   // the rib
  float far = smoothstep( 0.2, 0.6, fw / c );
  return vec4( mix( t, vec3( 0.23, 0.13, 0.035 ), far ), mix( k, 0.22 * m, far ) );
}
// clover from close by: leaves of three, each its own size and turn, the higher over the lower, grass between them. x how light, y: a leaf (1) or not (0)
// (v25-blick: round leaflets side by side made the lawn a reptile's skin)
vec2 boKlee( vec2 q ) {
  vec2 p = q / 0.021, i = floor( p - 0.5 ), e = vec2( 0.0 );
  float oben = 0.0;
  for ( int k = 0; k < 4; k ++ ) { vec2 j = i + vec2( k & 1, k >> 1 ); float h = boH( j + 4.7 );
    if ( h < 0.3 || h < oben ) continue;
    vec2 o = p - j - 0.5 - 0.7 * ( vec2( boH( j ), boH( j.yx + 9.1 ) ) - 0.5 );
    float m = length( o ) / ( ( 0.5 + 0.3 * h ) * ( 0.66 + 0.34 * cos( 3.0 * atan( o.y, o.x ) + 6.2832 * boH( j + 1.9 ) ) ) );
    if ( m < 1.0 ) { oben = h; e = vec2( ( 0.55 + 0.75 * h ) * ( 0.68 + 0.4 * smoothstep( 0.0, 0.6, m ) + 0.2 * smoothstep( 0.16, 0.0, abs( m - 0.6 ) ) ), 1.0 ); } }
  return e;
}
// v25-blick: the grain of the lawn from its photo (w: its place there, one tile 1.4 m; n: boTon's noises; d: metres from the eye). Close by at its own scale, mixed
// with itself turned, so that no tile shows; larger ones only from some metres on – at one's feet they were a smear
vec3 boKorn( vec2 w, vec3 n, float d ) {
  vec3 c = mix( boFoto( w ), boFoto( mat2( 0.8, -0.6, 0.6, 0.8 ) * w * 0.87 + 0.17 ), smoothstep( 0.35, 0.65, n.x ) );
  return mix( c, boFoto( mat2( 0.6, 0.8, -0.8, 0.6 ) * w * 0.37 + 0.43 ), 0.6 * smoothstep( 4.0, 11.0, d ) );
}
// a twig here and there under a tree: thin, bent, grey-brown (a: how much of it covers the ground here)
float boZweig( vec2 q, float m, float fw ) {
  vec2 p = q / 0.62, i = floor( p ); float a = boH( i + 5.3 ), b = boH( i.yx + 23.9 ), w = a * 6.2832;
  vec2 o = ( fract( p ) - 0.5 - 0.3 * vec2( a - 0.5, b - 0.5 ) ) * 0.62, d = mat2( cos( w ), - sin( w ), sin( w ), cos( w ) ) * o;
  float l = 0.07 + 0.12 * b, y = d.y + 0.9 * ( b - 0.5 ) * d.x * d.x / l, z = abs( d.x - 0.3 * l ) - 0.35 * l, br = 0.0045 * ( 1.0 - 0.6 * d.x / l );
  float s = 1.0 - smoothstep( br, br + fw, abs( y ) ), ast = ( 1.0 - smoothstep( 0.0025, 0.0025 + fw, abs( y - 0.7 * ( d.x - 0.1 * l ) ) ) ) * step( 0.1 * l, d.x ) * step( d.x, 0.55 * l );
  return step( boH( i + 8.8 ), m ) * max( s * step( abs( d.x ), l ), ast ) * ( 1.0 - smoothstep( 0.006, 0.02, fw ) );
}
`;
  return { U, N, TEXT, LAUB, BASIS, setze, tex };
})();
window.BODENGLSL = BODENGLSL;
