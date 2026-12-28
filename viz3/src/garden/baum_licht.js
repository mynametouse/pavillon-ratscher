// ===================== natur-baeume (22.12.2026): how leaves take the light (BAUMLICHT) =====================
// The leaf material of the tree kit (garden/trees.js buildTreeKind), a few lines in its fragment shader before anything else patches it. It
// takes the place of the material as it was – the same number of shader programs, no texture more, a handful of numbers as uniforms:
//   the picture   the leaf pictures come premultiplied (eztree/textures.js): divided by how much leaf there is in a texel they keep their colour
//                 from afar – before, the small mip levels mixed the clear ground in as black and a crown 50 m away was half as bright as near by
//   the grain     a card is a spray of some hundred leaves. At 20 m it is two dozen pixels large and a leaf less than one: the mip levels average
//                 it to a smooth patch, the alpha test cuts a hard edge round it – a crown of cabbages. Where the leaves get too small to be seen
//                 a grain about a pixel and a half large takes their place: here a leaf, there a gap, one in the light, one not. It is fixed to
//                 the card (it moves with the twig, it does not flicker) and changes its size with the distance by blending two octaves
//   twigs         a bare twig is a handful of hairlines: from 15 m each is thinner than a pixel, gone or a speck. The further away, the smaller the part of the
//                 picture a card shows, twice as large at twice the distance (lbZ, round the twig's middle lbA0) – fewer lines, always about a pixel wide,
//                 covering as much: a bare crown stays a bare crown. No grain on it, and no light comes through
//   edge-on       a card seen from its edge is a bright streak: it dissolves before it gets there (its twin of the cross stands broadside)
//   from afar     a crown has three sets of cards (garden/trees.js treeLeafLevels: all near, not half of them but larger from 30 m, a fifth from
//                 110 m). The cards that go shrink away and those that stay grow before the change comes (attribute karte: how far a corner lies
//                 from its card's middle, and what becomes of the card), so nobody sees one crown turn into another
//   white         the greens of a crown (its vertex colours, the kind's tint) are for leaves: what is white in a picture – blossom, the elder's umbels –
//                 takes their light and dark but not their colour
//   wood          the thin stems of a shrub lie in the mesh of its leaves (garden/trees.js einNetz – one draw call a kind and cell instead of
//                 two); they are told by their place beside the picture (uv.x > 1.5) and painted here
//   the normal    a card is seen from both sides, but the normal of a leaf is the crown's there (garden/baum_krone.js): three turned it round on
//                 every card seen from behind – half of the leaves on the sunny side were dark, half of those in the shade bright, and the
//                 crown was a flat grey
//   through       leaves let light through: looking towards the sun the crown's edge glows yellow-green, and the side away from the sun is not
//                 dead (the sun's shadow map still counts: only leaves the sun reaches)
//   sheen         the sky's reflection on thousands of small leaves is a grey veil: a hint of it is left, and it costs nothing (MATT)
//   the shade     light is thrown from leaf to leaf in a crown and comes through one onto the next: what comes from around counts two thirds more, and a
//                 little of the sun is everywhere in the crown, whatever its shadows say. The pictures' green is four tenths less saturated. The page's
//                 own light worked out for the tall alder beside the wooden house: its shade was a tenth of the light on the lawn (sRGB 14/32/7 – a black
//                 lump on the picture), a fifth of it now, as on a photo. The other half of that: garden/baum_ao.js
// The numbers were set by eye on pictures of the same trees from near and far, with and against the sun (docs/features/natur-baeume.md).
//   BAUMLICHT.blatt(mat, { px, weit })   patches a MeshStandardMaterial with map, alphaTest and vertexColors, returns it. px: how many pixels of the
//                 picture a card shows (512; 256 when it is a quarter of one), weit: { value } the factor on the levels' distances (VEG.lodK),
//                 flach: 1 for leaves that lie on the ground (they are always seen from a low angle: nothing dissolves)
//                 mat.userData.korn.value = BAUMLICHT.KORN.reisig when its picture is a bare twig (garden/laub_jahr.js), .laub for leaves
//   BAUMLICHT.satt(c, tint)   the mean colour c of a leaf picture as this material shows it (garden/laub_jahr.js bildMittel)
//   BAUMLICHT.BLICK           { value: { x, y, z, w: r } } v45-aufbau: a free view through the crowns: leaves between the camera and this place (three's axes) are left out, in
//                 a cone that is r wide there; r = 0: every leaf is drawn (as long as one watches something being built: gg/gg_schau.js). Their shadows stay
//   BAUMLICHT.AST             { value: 0 | 1 } V52: 1: the boughs there as well (one looks straight down into a workshop: gg/gg_werkbereich.js)
//   BAUMLICHT.RAUM            { n: { value }, k: { value: Float32Array } } V48: no bough in a house. n boxes of eight numbers (garden/baum_raum_rein.js): a card of a tree
//                 (blatt … raum) whose middle lies in one is not there – cut back, as one does with a crown that leans on a roof (gg/gg_kronen.js says which houses:
//                 planned, moved, today's). A tree that stands in the house itself – a lemon tree in the orangery – keeps its leaves
//   BAUMLICHT.holz(mat)       … and its boughs: patches the bark's material      BAUMLICHT.schatten(mat, raum)   … and the shadow of its leaves
//   BAUMLICHT.RUNDUM          { value } the share of the light that comes from around (1: as on a sunny day, whose light is thrown from leaf to leaf; at dusk nothing throws it on, and a crown
//                 is darker than the lawn, not brighter: the general planner lowers it, grund/welt/abendlicht.js)
//   BAUMLICHT.MARKE           { value } what leaves write into the alpha channel (garden/baum_ao.js), 1 but for the still picture's own pass
export const BAUMLICHT = (() => {
  const FERN = `#include <begin_vertex>
#ifdef USE_INSTANCING
  {
    float lbS = abs( karte.w ) < 1.5 ? 30.0 : 110.0;
    lbS = smoothstep( 0.62 * lbS * lbWeit, 0.98 * lbS * lbWeit, distance( cameraPosition, ( modelMatrix * vec4( instanceMatrix[ 3 ].xyz, 1.0 ) ).xyz ) );
    transformed += karte.xyz * ( karte.w > 0.0 ? 0.4 * lbS : - lbS );
    if ( lbRaumN > 0 && lbDrin( ( modelMatrix * instanceMatrix * vec4( position - karte.xyz, 1.0 ) ).xyz, ( modelMatrix * vec4( instanceMatrix[ 3 ].xyz, 1.0 ) ).xz ) ) transformed = position - karte.xyz;
  }
#endif`;
  // V48: is p in one of the houses – and the tree's foot o not? (its walls lie RAND inside the box)
  const MAXR = 12,
    RAND = 0.45,
    DRIN = `uniform int lbRaumN;
uniform vec4 lbRaum[ ${2 * MAXR} ];
bool lbDrin( const in vec3 p, const in vec2 o ) {
  for ( int i = 0; i < lbRaumN; i ++ ) {
    vec4 u = lbRaum[ 2 * i ], v = lbRaum[ 2 * i + 1 ];
    if ( p.y < v.z || p.y > v.w ) continue;
    vec2 d = p.xz - u.xy, e = o - u.xy;
    if ( abs( dot( d, u.zw ) ) > v.x || abs( d.y * u.z - d.x * u.w ) > v.y ) continue;
    if ( abs( dot( e, u.zw ) ) > v.x - ${RAND} || abs( e.y * u.z - e.x * u.w ) > v.y - ${RAND} ) return true;
  }
  return false;
}
`;
  // (whole numbers in, 0…1 out – three multiplications, no sine)
  const HASH = `uniform float lbPx, lbFlach, lbMarke;
uniform vec4 lbKorn, lbBlick;
const vec2 lbA0 = vec2( 0.47, 0.6 );
float lbHash( vec2 p ) { uvec2 q = uvec2( ivec2( p ) ) * uvec2( 1597334673u, 3812015801u ); return float( ( q.x ^ q.y ) * 1597334673u ) * 2.3283064e-10; }
`;
  const SATT = 0.62; // how much of the pictures' saturation is left
  // Most of a card is empty: that part ends at once, before anything is worked out; the grain is only worked out where it shows.
  // lbL: how many texels of the card's picture one pixel covers (log2) – the size of the leaves on the screen, whatever the picture's own size
  const BILD = `float lbG = 0.0, lbT = 0.5, lbE = 1.0;
  if ( lbBlick.w > 0.0 ) {
    vec3 lbD = ( viewMatrix * vec4( lbBlick.xyz, 1.0 ) ).xyz;
    float lbLg = length( lbD ), lbTa = - dot( vViewPosition, lbD ) / lbLg, lbR = lbBlick.w * mix( 0.5, 1.0, clamp( lbTa / lbLg, 0.0, 1.0 ) );
    float lbQ = length( vViewPosition + lbD * ( lbTa / lbLg ) );
    if ( lbTa < lbLg - 0.6 * lbBlick.w && lbQ < lbR * ( 0.78 + 0.22 * lbHash( floor( gl_FragCoord.xy * 0.5 ) ) ) ) discard;
  }
#ifdef USE_MAP
  vec2 lbX = dFdx( vMapUv ), lbY = dFdy( vMapUv );
  vec4 sampledDiffuseColor;
  float lbP = lbKorn.w > 0.5 ? 512.0 : lbPx, lbL = 0.5 * log2( lbP * lbP * max( dot( lbX, lbX ), dot( lbY, lbY ) ) + 1e-6 );
  if ( lbKorn.w > 0.5 ) {
    float lbZ = exp2( - floor( max( lbL - 1.3, 0.0 ) ) );
    sampledDiffuseColor = textureGrad( map, lbA0 + ( vMapUv - lbA0 ) * lbZ, lbX * lbZ * 0.66, lbY * lbZ * 0.66 );
  } else sampledDiffuseColor = texture2D( map, vMapUv, - 0.6 );
  vec3 lbN = cross( dFdx( vViewPosition ), dFdy( vViewPosition ) );
  if ( vMapUv.x > 1.5 ) {
    diffuseColor = vec4( vec3( 0.142, 0.114, 0.086 ) * ( 0.78 + 0.44 * lbHash( floor( vMapUv * vec2( 26.0, 2.0 ) ) ) ), 1.0 );
  } else {
    if ( sampledDiffuseColor.a < 0.02 ) discard;
    diffuseColor *= sampledDiffuseColor;
    diffuseColor.rgb /= max( diffuseColor.a, 0.12 );
    diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ), diffuseColor.rgb, ${SATT.toFixed(2)} );
    float lbW = ( 1.0 - lbKorn.w ) * clamp( 3.0 * ( min( sampledDiffuseColor.r, sampledDiffuseColor.b ) / max( sampledDiffuseColor.g, 0.004 ) - 0.55 ), 0.0, 1.0 );
    if ( lbW > 0.0 ) {
      vec3 lbC = max( vColor.rgb * diffuse, vec3( 0.02 ) );
      diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( dot( lbC, vec3( 0.3, 0.6, 0.1 ) ) ) / lbC, lbW );
    }
    lbG = smoothstep( lbKorn.z, lbKorn.z + 1.8, lbL );
    if ( lbG > 0.0 ) {
      float lbK = max( lbL, 0.0 ) + 0.585, lbF = fract( lbK );
      vec2 lbS = vMapUv * lbPx * exp2( - floor( lbK ) );
      float lbA = lbHash( floor( lbS ) ), lbB = lbHash( floor( lbS * 0.5 ) );
      lbT = clamp( ( mix( lbA, lbB, lbF ) - 0.5 ) / sqrt( 1.0 - 2.0 * lbF + 2.0 * lbF * lbF ) + 0.5, 0.0, 1.0 );
      diffuseColor.rgb *= 1.0 + 0.7 * lbG * ( mix( fract( lbA * 61.7 ), fract( lbB * 61.7 ), lbF ) - 0.5 );
    }
    vec3 lbV = isOrthographic ? vec3( 0.0, 0.0, 1.0 ) : normalize( vViewPosition );
    lbE = max( lbFlach, smoothstep( 0.06, 0.34, abs( dot( lbN, lbV ) ) / max( length( lbN ), 1e-12 ) ) );
  }
#endif`;
  const TEST = `#ifdef USE_ALPHATEST
  if ( diffuseColor.a * lbE < mix( alphaTest - 0.07 * lbKorn.w, lbKorn.x + lbKorn.y * lbT, lbG ) ) discard;
#endif`;
  const NORMAL = `#include <normal_fragment_begin>
#ifndef FLAT_SHADED
  normal = normalize( vNormal );
  nonPerturbedNormal = normal;
#endif`;
  // three reckons every lamp and the whole sky as they shine back from a lacquered thing: a third of the time a leaf's pixel took, for a grey veil that
  // was then taken off again. A leaf is matt: each lamp once, the sky read once instead of three times, its sheen a hint of the same light;
  // the sun's sheen is a line in DURCH
  const MATT = `#include <lights_physical_pars_fragment>
uniform float lbRundum;
void lbLampe( const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 c, const in PhysicalMaterial m, inout ReflectedLight r ) {
  r.directDiffuse += saturate( dot( n, l.direction ) ) * RECIPROCAL_PI * l.color * m.diffuseColor;
}
void lbHimmel( const in vec3 g, const in vec3 e, const in vec3 k, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 c, const in PhysicalMaterial m, inout ReflectedLight r ) {
  // light from the sky, thrown on from leaf to leaf: two thirds more of it. (The page's picture of the sky stands on brown ground: from below it lit
  // the leaves olive and the blossom salmon; here it is a lawn.) Only the sky's: a camp fire's light comes by lbRund, as strong as on the grass beside it
  r.indirectDiffuse += 0.96 * lbRundum * RECIPROCAL_PI * e * m.diffuseColor * mix( vec3( 1.47, 1.94, 1.58 ), vec3( 1.8, 1.78, 1.42 ), smoothstep( - 0.9, 0.5, dot( n, viewMatrix[ 1 ].xyz ) ) );
  r.indirectSpecular += 0.012 * RECIPROCAL_PI * e;
}
void lbRund( const in vec3 e, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 c, const in PhysicalMaterial m, inout ReflectedLight r ) {
  float s = 1.0;
#ifdef USE_ENVMAP
  // (an arm's length from a fire the leaves are brighter than any picture can show: they glow, they do not burn out)
  s += 0.035 * max( max( e.r, max( e.g, e.b ) ) - 3.0, 0.0 );
#endif
  r.indirectDiffuse += e / s * RECIPROCAL_PI * m.diffuseColor;
}
#define PAV_DURCH
#undef RE_Direct
#define RE_Direct lbLampe
#undef RE_IndirectSpecular
#define RE_IndirectSpecular lbHimmel
#undef RE_IndirectDiffuse
#define RE_IndirectDiffuse lbRund
#define getIBLRadiance( a, b, c ) vec3( 0.0 )`;
  const DURCH = `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  { // the sun is the last light three goes through: directLight holds its direction and what the shadows leave of it
    float nbL = dot( normal, directLight.direction ), nbV = saturate( - dot( geometryViewDir, directLight.direction ) ), nbN = saturate( 0.35 - nbL );
    // (towards the sun one looks at the leaves' unlit side: less thrown back, more come through)
    reflectedLight.directDiffuse *= 1.0 - 0.55 * nbV;
    // (a green or a yellow leaf lets yellow-green light through, a white petal white light)
    float lbB = clamp( 1.5 * ( diffuseColor.g - diffuseColor.b ) / max( diffuseColor.g, 0.02 ) - 0.2, 0.0, 1.0 );
    reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * mix( vec3( 1.0, 0.97, 0.94 ), vec3( 1.22, 1.16, 0.22 ), lbB ) * ( 0.4 * nbV * nbV * nbV + 0.22 * nbN ) * ( 1.0 - lbKorn.w ) * RECIPROCAL_PI;
    float nbH = saturate( dot( normal, normalize( directLight.direction + geometryViewDir ) ) );
    reflectedLight.directSpecular += 0.0066 * saturate( nbL ) * nbH * nbH * nbH * nbH * directLight.color;
    // the sun on the other leaves: thrown on from one to the next it lights the crown from within, where no ray of its own arrives
    reflectedLight.indirectDiffuse += directionalLights[ 0 ].color * diffuseColor.rgb * vec3( 0.035, 0.055, 0.02 ) * RECIPROCAL_PI;
  }
#endif`;
  // the grain: [least, span] of the threshold that decides whether a leaf is there, from how small the leaves are it takes over (log2 of the texels
  // under a pixel). Litter is a few leaves on the lawn: what they cover is what is seen of them, and that much earlier. The last number: 1 for twigs
  const KORN = { laub: [0.16, 0.66, 2.2, 0], reisig: [0, 0, 50, 1], streu: [0.01, 0.72, 0.4, 0] };
  const EINS = { value: 1 },
    BLICK = { value: { x: 0, y: 0, z: 0, w: 0 } },
    AST = { value: 0 },
    KEIN = { value: 0 },
    RAUM = { max: MAXR, rand: RAND, n: { value: 0 }, k: { value: new Float32Array(8 * MAXR) } },
    RUNDUM = { value: 1 },
    MARKE = { value: 1 }; // what the leaves write into the alpha channel (garden/baum_ao.js; 1: solid, like everything)
  // what a leaf picture's mean colour c comes out as under a kind's tint (linear, both): as BILD reckons it, the tint taken out again
  function satt(c, ton = [1, 1, 1]) {
    const v = c.map((q, i) => q * ton[i]),
      l = 0.3 * v[0] + 0.6 * v[1] + 0.1 * v[2];
    return v.map((q, i) => (l + (q - l) * SATT) / Math.max(0.02, ton[i]));
  }
  function blatt(m, { px = 512, weit = EINS, flach = 0, raum = false } = {}) {
    const prev = m.onBeforeCompile,
      key = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null;
    const korn = { value: flach ? KORN.streu : KORN.laub };
    m.userData.korn = korn;
    m.onBeforeCompile = (sh, r) => {
      if (prev) prev.call(m, sh, r);
      sh.uniforms.lbPx = { value: px };
      sh.uniforms.lbWeit = weit;
      sh.uniforms.lbFlach = { value: flach };
      sh.uniforms.lbKorn = korn;
      sh.uniforms.lbMarke = MARKE;
      sh.uniforms.lbRundum = RUNDUM;
      sh.uniforms.lbBlick = BLICK;
      sh.uniforms.lbRaumN = raum ? RAUM.n : KEIN; // (one program for all of them)
      sh.uniforms.lbRaum = RAUM.k;
      sh.vertexShader = sh.vertexShader
        .replace('void main() {', 'attribute vec4 karte;\nuniform float lbWeit;\n' + DRIN + 'void main() {')
        .replace('#include <begin_vertex>', FERN);
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', HASH + 'void main() {')
        .replace('#include <lights_physical_pars_fragment>', MATT)
        .replace('#include <map_fragment>', BILD)
        .replace('#include <alphatest_fragment>', TEST)
        .replace('#include <normal_fragment_begin>', NORMAL)
        .replace('#include <lights_fragment_end>', DURCH)
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.a = lbMarke;');
    };
    m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|laub';
    return m;
  }
  // V48: the boughs that would grow into a house are sawn off (told corner by corner of the bark: the cut lies a hand's breadth before the wall); the trunk stays
  function holz(m) {
    m.onBeforeCompile = sh => {
      sh.uniforms.lbRaumN = RAUM.n;
      sh.uniforms.lbRaum = RAUM.k;
      sh.uniforms.lbBlick = BLICK;
      sh.uniforms.lbAst = AST;
      sh.vertexShader = sh.vertexShader
        .replace('void main() {', 'varying float lbAb;\n' + DRIN + 'void main() {')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
  lbAb = 0.0;
#ifdef USE_INSTANCING
  if ( lbRaumN > 0 ) {
    vec3 lbP = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
    vec2 lbO = ( modelMatrix * vec4( instanceMatrix[ 3 ].xyz, 1.0 ) ).xz;
    if ( distance( lbP.xz, lbO ) > 0.6 && lbDrin( lbP, lbO ) ) lbAb = 1.0;
  }
#endif`
        );
      sh.fragmentShader = sh.fragmentShader.replace(
        'void main() {',
        `varying float lbAb;
uniform vec4 lbBlick;
uniform float lbAst;
void main() {
  if ( lbAb > 0.5 ) discard;
  if ( lbAst > 0.5 && lbBlick.w > 0.0 ) {
    vec3 lbD = ( viewMatrix * vec4( lbBlick.xyz, 1.0 ) ).xyz;
    float lbLg = length( lbD ), lbTa = - dot( vViewPosition, lbD ) / lbLg;
    if ( lbTa < lbLg - 0.6 * lbBlick.w && length( vViewPosition + lbD * ( lbTa / lbLg ) ) < lbBlick.w * mix( 0.5, 1.0, clamp( lbTa / lbLg, 0.0, 1.0 ) ) ) discard;
  }`
      );
    };
    m.customProgramCacheKey = () => 'laub, ab, ast';
    return m;
  }
  function schatten(m, raum) {
    const prev = m.onBeforeCompile,
      key = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null;
    m.onBeforeCompile = (sh, r) => {
      if (prev) prev.call(m, sh, r);
      sh.uniforms.lbRaumN = raum ? RAUM.n : KEIN;
      sh.uniforms.lbRaum = RAUM.k;
      sh.vertexShader = sh.vertexShader
        .replace('void main() {', 'attribute vec4 karte;\n' + DRIN + 'void main() {')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
#ifdef USE_INSTANCING
  if ( lbRaumN > 0 && lbDrin( ( modelMatrix * instanceMatrix * vec4( position - karte.xyz, 1.0 ) ).xyz, ( modelMatrix * vec4( instanceMatrix[ 3 ].xyz, 1.0 ) ).xz ) ) transformed = position - karte.xyz;
#endif`
        );
    };
    m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|ab';
    return m;
  }
  return {
    blatt,
    holz,
    schatten,
    satt,
    KORN,
    MARKE,
    RUNDUM,
    BLICK,
    AST,
    RAUM,
    FERN,
    HASH,
    BILD,
    TEST,
    NORMAL,
    MATT,
    DURCH,
  };
})();
