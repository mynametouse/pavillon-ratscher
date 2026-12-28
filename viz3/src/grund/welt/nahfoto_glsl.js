// ===================== planer: the aerial photo at one's feet (NAHFOTO, one piece of the ground's shader) =====================
// Beyond the border the ground wears the photo of the state (welt/luftboden.js). A pixel of it is 15 cm wide: from above that is a village, at eye level it was a smear. So up close the photo
// only says what lies there and in what colour. Its edges run along tufts and stones instead of through a fog, its shadows (the sun of another day) fade, and blades, grit and crumbs come from
// the ground's own pictures (core/detail.js: one more read, no texture slot more). From the next street on, and from a roof's height, it is the photo as it is.
//   NAHFOTO(layer, tile) → GLSL   layer, tile: asphalt in core/detail.js. Needs tDet, uGeoTex, uGeoBox, uGeoGain, geoAlbN (garden/env.js), boN (garden/boden_glsl.js)
//     nahFoto(place, place in the photo, photo's colour there, how much the photo counts there, the lawn's colour, the noises of boTon, 1 on a way of the packet,
//             from there to the eye (vViewPosition)) → colour. In the garden itself, and far off, it costs nothing: only reads with a level of their own stand in its branch
//     The simple view (boot/ohne_3d.js: a graphics that gave up) does without: the photo as it is, the grain is one everywhere
//     gNah     how much of it is near ground     gNahK  … and how much of that is bare (for the relief, garden/env.js)     gNahGras, gNahKies  the grain of lawn and gravel over its own mean
import { OHNE3D } from '../../boot/ohne_3d.js';
const KURZ = `
float gNah = 0.0, gNahK = 0.0; vec3 gNahGras = vec3( 1.0 ), gNahKies = vec3( 1.0 );
vec3 nahFoto( vec2 p, vec2 u, vec3 c, float gilt, vec3 rasen, vec3 n, float weg, vec3 auge ) { return c; }
`;
export const NAHFOTO = (layer, tile) =>
  OHNE3D.einfach
    ? KURZ
    : `
float gNah = 0.0, gNahK = 0.0; vec3 gNahGras = vec3( 1.0 ), gNahKies = vec3( 1.0 );
vec3 nahFoto( vec2 p, vec2 u, vec3 c, float gilt, vec3 rasen, vec3 n, float weg, vec3 auge ) {
  vec2 fuss = vec2( length( dFdx( p ) ), length( dFdy( p ) ) );   // a pixel of the page on the ground, metres
  gNah = gilt * ( 1.0 - smoothstep( 22.0, 85.0, length( auge ) ) ) * ( 1.0 - smoothstep( 8.0, 30.0, ( vec4( auge, 0.0 ) * viewMatrix ).y ) );   // (how far off the eye is, and how high above this place)
  if ( gNah > 0.0 ) {
    const vec3 L = vec3( 0.3, 0.59, 0.11 );
    // the edges: photo and measure are read a little beside the place, along the grain of the ground's own pictures. Where a pixel of the page is wider than that grain nothing is moved: it would flicker
    float fein = 1.0 - smoothstep( 0.07, 0.35, max( fuss.x, fuss.y ) );
    vec2 z = fein * ( vec2( n.z, boN( p.yx * 6.7 + 5.1 ) ) - 0.5 + 0.7 * ( vec2( gNahGras.g, gNahKies.g ) - 1.0 ) );
    vec3 s = mix( c, geoAlbN( textureLod( uGeoTex, u + z * 0.55 * uGeoBox.z, 0.0 ).rgb, uGeoGain ), fein );
    float l = max( dot( s, L ), 0.004 );
    vec3 f = s / l;
    // a shadow in the photo is blue and black, whatever it falls on: there the land around says what it is (5 m), and it is drawn towards the middle like any glare
    vec3 um = geoAlbN( textureLod( uGeoTex, u, 5.0 ).rgb, uGeoGain );
    f = mix( f, um / max( dot( um, L ), 0.004 ), 1.0 - smoothstep( 0.03, 0.085, l ) );
    float hell = 0.125 * pow( l / 0.125, l < 0.125 ? 0.42 : 0.62 );
    // what is green has blades (LUFTREIN.sommer has made dry and winter grass just green enough for this), and so has what is dark and no way (shade falls on grass more often than on a square);
    // a way of the packet has none, whatever crown hangs over it in the photo; grey is stone, brown is soil
    float gr = smoothstep( -0.01, 0.055, f.g - max( f.r, f.b ) + 0.08 * fein * ( n.z - 0.5 ) + 0.05 * ( z.x + z.y ) + 0.16 * ( 1.0 - smoothstep( 0.03, 0.12, l ) ) ) * ( 1.0 - weg );
    vec3 halm = mix( f, rasen / max( dot( rasen, L ), 0.01 ), 0.6 ) * gNahGras * mix( 0.82, 1.16, 0.5 * n.y + 0.5 * n.z );
    // (a roof that leans over its wall in the photo lies red on the ground beside it; and shade makes no blue stone)
    vec3 g = mix( f, vec3( 1.04, 1.0, 0.92 ), 0.35 + 0.6 * max( smoothstep( 0.2, 0.5, f.r - f.g ), smoothstep( 0.0, 0.2, f.b - f.r ) ) );
    const float K = ${(1 / tile).toFixed(4)};
    vec3 a = textureLod( tDet, vec3( p * K, ${layer.toFixed(1)} ), log2( K * float( textureSize( tDet, 0 ).x ) * sqrt( fuss.x * fuss.y ) ) ).rgb / max( textureLod( tDet, vec3( 0.5, 0.5, ${layer.toFixed(1)} ), 12.0 ).rgb, vec3( 0.015 ) );
    g *= mix( mix( vec3( 1.0 ), gNahKies, 0.75 ), a, 1.0 - smoothstep( 0.06, 0.14, f.r - f.b ) ) * mix( 0.9, 1.1, n.y );
    gNahK = 1.0 - gr;
    c = mix( c, mix( g, halm, gr ) * hell, gNah );   // (where the photo counts half the caller mixes once more: the seam of a metre at the border)
  }
  return c;
}
`;
