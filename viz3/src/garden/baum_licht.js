// ===================== natur-baeume (22.12.2026): how leaves take the light (BAUMLICHT) =====================
// The leaf material of the tree kit (garden/trees.js buildTreeKind), a few lines in its fragment shader before anything else patches it. It
// takes the place of the material as it was – the same number of shader programs, no texture more, a handful of numbers as uniforms:
//   the picture   the leaf pictures come premultiplied (eztree/textures.js): divided by how much leaf there is in a texel they keep their colour
//                 from afar – before, the small mip levels mixed the clear ground in as black and a crown 50 m away was half as bright as near by
//   the grain     a card is a spray of some hundred leaves. At 20 m it is two dozen pixels large and a leaf less than one: the mip levels average
//                 it to a smooth patch, the alpha test cuts a hard edge round it – a crown of cabbages. Where the leaves get too small to be seen
//                 a grain about a pixel and a half large takes their place: here a leaf, there a gap, one in the light, one not. It is fixed to
//                 the card (it moves with the twig, it does not flicker) and changes its size with the distance by blending two octaves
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
//   sheen         the sky's reflection on thousands of small leaves is a grey veil: a third of it is left
//   the shade     light is thrown from leaf to leaf in a crown: what comes from around counts a third more and is a little greener. The pictures'
//                 green is a fifth less saturated – measured on the page's own pictures the shade of the crowns was nearly black and a poster's
//                 green (sRGB 1/9/0 to 10/32/4), leaves in the shade are about 25/33/18
// The numbers were set by eye on pictures of the same trees from near and far, with and against the sun (docs/features/natur-baeume.md).
//   BAUMLICHT.blatt(mat, { px, weit })   patches a MeshStandardMaterial with map, alphaTest and vertexColors, returns it. px: how many pixels of the
//                 picture a card shows (512; 256 when it is a quarter of one), weit: { value } the factor on the levels' distances (VEG.lodK),
//                 flach: 1 for leaves that lie on the ground (they are always seen from a low angle: nothing dissolves)
//                 mat.userData.korn.value = BAUMLICHT.KORN.reisig when its picture is a bare twig (garden/laub_jahr.js), .laub for leaves
export const BAUMLICHT = (() => {
  const FERN = `#include <begin_vertex>
#ifdef USE_INSTANCING
  {
    float lbS = abs( karte.w ) < 1.5 ? 30.0 : 110.0;
    lbS = smoothstep( 0.62 * lbS * lbWeit, 0.98 * lbS * lbWeit, distance( cameraPosition, ( modelMatrix * vec4( instanceMatrix[ 3 ].xyz, 1.0 ) ).xyz ) );
    transformed += karte.xyz * ( karte.w > 0.0 ? 0.4 * lbS : - lbS );
  }
#endif`;
  // (whole numbers in, 0…1 out – three multiplications, no sine)
  const HASH = `uniform float lbPx, lbFlach;
uniform vec4 lbKorn;
float lbHash( vec2 p ) { uvec2 q = uvec2( ivec2( p ) ) * uvec2( 1597334673u, 3812015801u ); return float( ( q.x ^ q.y ) * 1597334673u ) * 2.3283064e-10; }
`;
  // Most of a card is empty: that part ends at once, before anything is worked out; the grain is only worked out where it shows.
  // lbL: how many texels of the card's picture one pixel covers (log2) – the size of the leaves on the screen, whatever the picture's own size
  const BILD = `float lbG = 0.0, lbT = 0.5, lbE = 1.0;
#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv, - 0.6 );
  vec2 lbX = dFdx( vMapUv ), lbY = dFdy( vMapUv );
  vec3 lbN = cross( dFdx( vViewPosition ), dFdy( vViewPosition ) );
  if ( vMapUv.x > 1.5 ) {
    diffuseColor = vec4( vec3( 0.142, 0.114, 0.086 ) * ( 0.78 + 0.44 * lbHash( floor( vMapUv * vec2( 26.0, 2.0 ) ) ) ), 1.0 );
  } else {
    if ( sampledDiffuseColor.a < 0.02 ) discard;
    diffuseColor *= sampledDiffuseColor;
    diffuseColor.rgb /= max( diffuseColor.a, 0.12 );
    diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ) ), diffuseColor.rgb, 0.8 );
    float lbW = clamp( 3.0 * ( min( sampledDiffuseColor.r, sampledDiffuseColor.b ) / max( sampledDiffuseColor.g, 0.004 ) - 0.55 ), 0.0, 1.0 );
    if ( lbW > 0.0 ) {
      vec3 lbC = max( vColor.rgb * diffuse, vec3( 0.02 ) );
      diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( dot( lbC, vec3( 0.3, 0.6, 0.1 ) ) ) / lbC, lbW );
    }
    float lbL = 0.5 * log2( lbPx * lbPx * max( dot( lbX, lbX ), dot( lbY, lbY ) ) + 1e-6 );
    lbG = smoothstep( lbKorn.z, lbKorn.w, lbL );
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
  if ( diffuseColor.a * lbE < mix( alphaTest, lbKorn.x + lbKorn.y * lbT, lbG ) ) discard;
#endif`;
  const NORMAL = `#include <normal_fragment_begin>
#ifndef FLAT_SHADED
  normal = normalize( vNormal );
  nonPerturbedNormal = normal;
#endif`;
  const DURCH = `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  { // the sun is the last light three goes through: directLight holds its direction and what the shadows leave of it
    float nbV = saturate( - dot( geometryViewDir, directLight.direction ) ), nbN = saturate( 0.35 - dot( normal, directLight.direction ) );
    // (towards the sun one looks at the leaves' unlit side: less thrown back, more come through)
    reflectedLight.directDiffuse *= 1.0 - 0.55 * nbV;
    // (a green or a yellow leaf lets yellow-green light through, a white petal white light)
    float lbB = clamp( 1.5 * ( diffuseColor.g - diffuseColor.b ) / max( diffuseColor.g, 0.02 ) - 0.2, 0.0, 1.0 );
    reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * mix( vec3( 1.0, 0.97, 0.94 ), vec3( 1.22, 1.16, 0.22 ), lbB ) * ( 0.4 * nbV * nbV * nbV + 0.22 * nbN ) * RECIPROCAL_PI;
  }
#endif
  reflectedLight.indirectDiffuse *= vec3( 1.36, 1.4, 1.24 );
  reflectedLight.indirectSpecular *= 0.34;
  reflectedLight.directSpecular *= 0.5;`;
  // the grain: [least, span] of the threshold that decides whether a leaf is there, [from, to] how small the leaves are when it takes over (log2 of
  // the texels under a pixel). A bare twig is a few lines on an empty card, litter a few leaves on the lawn: what they cover is what is seen of them, and that much earlier
  const KORN = { laub: [0.16, 0.66, 2.2, 4.0], reisig: [0.01, 0.8, 0.3, 2.0], streu: [0.01, 0.72, 0.4, 2.2] };
  const EINS = { value: 1 };
  function blatt(m, { px = 512, weit = EINS, flach = 0 } = {}) {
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
      sh.vertexShader = sh.vertexShader
        .replace('void main() {', 'attribute vec4 karte;\nuniform float lbWeit;\nvoid main() {')
        .replace('#include <begin_vertex>', FERN);
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', HASH + 'void main() {')
        .replace('#include <map_fragment>', BILD)
        .replace('#include <alphatest_fragment>', TEST)
        .replace('#include <normal_fragment_begin>', NORMAL)
        .replace('#include <lights_fragment_end>', DURCH);
    };
    m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|laub';
    return m;
  }
  return { blatt, KORN, FERN, HASH, BILD, TEST, NORMAL, DURCH };
})();
