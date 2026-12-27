// planer: the roads and paths of the packet are part of the ground's picture (grund/welt/boden_bild.js) – here what others ask of ROADS: the height of the ground without
// a planned mound (gbau/gb_huegel_3d.js), and the season of lawn and meadow in the ground's shader (garden/boden_jahr.js sets uJahr, as in world/roads.js of the other garden)
import * as THREE from 'three';
import { LATE } from '../core/late.js';
import { GELAENDE } from '../grund/welt/gelaende.js';
export const ROADS = {
  U: { uJahr: { value: new THREE.Vector4(1, 1, 1, 0) } },
  groundAt: (x, y) => GELAENDE.hoehe(x, y),
  shader(sh) {
    sh.uniforms.uJahr = ROADS.U.uJahr;
    return `uniform vec4 uJahr; float gRdCov = 0.0, gRdPud = 0.0; vec3 roadShade( vec2 p, vec3 c, float d ) { return c; } vec3 landDetail( vec2 p, vec3 c, float d ) { return c; } vec3 landHi( vec3 c ) { return c; }
    float jgH( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
    float jgN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); vec2 u = f * f * ( 3.0 - 2.0 * f ); return mix( mix( jgH( i ), jgH( i + vec2( 1.0, 0.0 ) ), u.x ), mix( jgH( i + vec2( 0.0, 1.0 ) ), jgH( i + vec2( 1.0, 1.0 ) ), u.x ), u.y ); }
    vec3 jahrGras( vec2 p, vec3 c ) { if ( uJahr.a < 0.003 ) return c;
      float g = clamp( ( c.g - max( c.r, c.b ) ) * 14.0, 0.0, 1.0 ), w = uJahr.a > 0.99 ? 1.0 : smoothstep( 0.0, 0.5, uJahr.a * 1.5 - jgN( p * 0.21 ) );
      return mix( c, dot( c, vec3( 0.3, 0.59, 0.11 ) ) * uJahr.rgb, 0.8 * w * g ); }
    `;
  },
};
window.ROADS = ROADS;
LATE.ROADS = ROADS;
